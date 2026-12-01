package vn.rearpet.assistant;

import android.os.Bundle;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;

/** Chỉ có khuôn mặt, chạy trên màn hình sau. */
public class RearActivity extends WebActivity {
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        // Giữ sáng để mặt sau còn nhận chạm; tốn pin hơn.
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        setShowWhenLocked(true);
        setTurnScreenOn(true);
        load("?rear=1");
    }

    // Đóng hẳn trợ lý; màn hình sau trở về giao diện của hệ thống.
    @Override
    protected void closeRear() {
        finishAndRemoveTask();
    }

    @Override
    public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        WindowInsetsController c = getWindow().getInsetsController();
        if (focused && c != null) {
            c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            c.hide(WindowInsets.Type.systemBars());
        }
    }
}
