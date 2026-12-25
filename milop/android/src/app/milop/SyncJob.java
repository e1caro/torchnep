package app.milop;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;

/** Every quarter of an hour, with a network: the forecast, and the other devices in case they were away. */
public final class SyncJob extends JobService {
    static void plan(Context c) {
        JobScheduler js = c.getSystemService(JobScheduler.class);
        if (js.getPendingJob(1) != null) return;
        js.schedule(new JobInfo.Builder(1, new ComponentName(c, SyncJob.class)).setPeriodic(15 * 60 * 1000L)
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true).build());
    }

    @Override
    public boolean onStartJob(JobParameters p) {
        Listener.again(this);
        Core.work.execute(() -> {
            try {
                Core.call(this, "phone", Phone.state(this));
                Core.call(this, "sync", null);
                Wake.set(this);
                Widgets.refresh(this);
            } catch (Exception e) {
                android.util.Log.w(Core.TAG, "sync", e);
            }
            jobFinished(p, false);
        });
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters p) {
        return false;
    }
}
