package com.workbench.checkin;

import android.Manifest;
import android.content.Context;
import android.database.Cursor;
import android.provider.CalendarContract.Events;
import android.provider.CalendarContract.Reminders;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.UUID;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

/** Exercises the installed device's actual CalendarProvider with isolated temporary occurrences. */
@RunWith(AndroidJUnit4.class)
public class CalendarCompletionTest {
    private int rows(Context context,android.net.Uri uri,String column,long id) {
        String selection=column+"=?"+(uri.equals(Events.CONTENT_URI)?" AND "+Events.DELETED+"=0":"");
        try(Cursor cursor=context.getContentResolver().query(uri,new String[]{"_id"},selection,new String[]{String.valueOf(id)},null)){
            assertNotNull(cursor);return cursor.getCount();
        }
    }
    @Test public void completionRemovesTheRealCalendarOccurrenceAndUndoRestoresIt() throws Exception {
        Context context=InstrumentationRegistry.getInstrumentation().getTargetContext();
        for(String permission:new String[]{Manifest.permission.READ_CALENDAR,Manifest.permission.WRITE_CALENDAR})
            InstrumentationRegistry.getInstrumentation().getUiAutomation().grantRuntimePermission(context.getPackageName(),permission);
        String parent="completion-test-"+UUID.randomUUID();long start=System.currentTimeMillis()+600000;
        SimpleDateFormat format=new SimpleDateFormat("yyyy-MM-dd",Locale.ROOT);
        String today=parent+"@"+format.format(new Date(start)),next=parent+"@"+format.format(new Date(start+86400000L));
        synchronized(CalendarRepository.class){
            CalendarRepository repository=new CalendarRepository(context);repository.markCloudOnly(parent);
            try {
                long id=repository.upsertEvent(today,"期待临时测试·当天",start,start+60000,0,"临时测试，结束后清理",false,true);
                long future=repository.upsertEvent(next,"期待临时测试·下次",start+86400000L,start+86460000L,0,"临时测试，结束后清理",false,true);
                assertTrue(id>0);assertTrue(future>0);assertEquals(1,rows(context,Events.CONTENT_URI,Events._ID,id));
                assertEquals(1,rows(context,Reminders.CONTENT_URI,Reminders.EVENT_ID,id));
                assertEquals(0,repository.upsertEvent(today,"期待临时测试·当天",start,start+60000,0,"",true,false));
                assertEquals(0,rows(context,Events.CONTENT_URI,Events._ID,id));
                assertEquals(0,rows(context,Reminders.CONTENT_URI,Reminders.EVENT_ID,id));
                assertFalse(context.getSharedPreferences("calendar-events",0).contains(today));
                assertFalse(context.getSharedPreferences("calendar-deletions",0).contains(today));
                assertEquals(1,rows(context,Events.CONTENT_URI,Events._ID,future));
                assertEquals(1,rows(context,Reminders.CONTENT_URI,Reminders.EVENT_ID,future));
                assertEquals(0,repository.upsertEvent(today,"期待临时测试·当天",start,start+60000,0,"",true,false));
                long restored=repository.upsertEvent(today,"期待临时测试·当天",start,start+60000,0,"",false,true);
                assertTrue(restored>0);assertNotEquals(id,restored);
                assertEquals(1,rows(context,Reminders.CONTENT_URI,Reminders.EVENT_ID,restored));
                assertEquals(restored,repository.upsertEvent(today,"期待临时测试·当天",start,start+60000,0,"",false,true));
            } finally {
                repository.deleteEvent(today);repository.deleteEvent(next);
                context.getSharedPreferences("calendar-cloud-only",0).edit().remove(parent).commit();
            }
        }
    }
}
