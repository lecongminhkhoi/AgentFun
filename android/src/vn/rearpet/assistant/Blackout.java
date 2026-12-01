package vn.rearpet.assistant;

import android.app.Activity;
import android.graphics.Color;
import android.os.Build;
import android.view.GestureDetector;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.TextView;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

/**
 * Làm tối đen màn hình trước mà không cần quyền đặc biệt: phủ nền đen, hạ độ sáng của cửa sổ
 * về thấp nhất và nuốt mọi lần chạm. Điểm ảnh đen trên OLED không phát sáng, nhưng máy vẫn thức,
 * nhờ vậy màn hình sau tiếp tục chạy.
 */
final class Blackout {
    private final Activity activity;
    private final View content;
    private final Runnable onChange;
    private FrameLayout cover;
    private OnBackInvokedCallback back;

    Blackout(Activity activity, View content, Runnable onChange) {
        this.activity = activity;
        this.content = content;
        this.onChange = onChange;
    }

    boolean active() {
        return cover != null;
    }

    void show() {
        if (active()) return;
        cover = new FrameLayout(activity);
        cover.setBackgroundColor(Color.BLACK);

        TextView hint = new TextView(activity);
        hint.setText(Strings.get(activity, "tapTwice"));
        hint.setTextColor(0xFF8295B0);
        hint.setGravity(Gravity.CENTER);
        cover.addView(hint, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        hint.animate().alpha(0f).setStartDelay(2500).setDuration(600);

        GestureDetector taps = new GestureDetector(activity, new GestureDetector.SimpleOnGestureListener() {
            @Override
            public boolean onDown(MotionEvent e) {
                return true;
            }

            @Override
            public boolean onDoubleTap(MotionEvent e) {
                hide();
                return true;
            }
        });
        cover.setOnTouchListener((v, event) -> {
            taps.onTouchEvent(event);
            return true;
        });

        // Gắn vào DecorView để phủ kín cả vùng thanh trạng thái và thanh điều hướng.
        ((ViewGroup) activity.getWindow().getDecorView()).addView(cover, new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setWindow(0f, true);
        hideBars();

        if (Build.VERSION.SDK_INT >= 33) {
            back = this::hide;
            activity.getOnBackInvokedDispatcher()
                    .registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, back);
        }
        content.setVisibility(View.INVISIBLE);
        onChange.run();
    }

    void hide() {
        if (!active()) return;
        ((ViewGroup) cover.getParent()).removeView(cover);
        cover = null;
        setWindow(WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE, false);
        WindowInsetsController c = activity.getWindow().getInsetsController();
        if (c != null) c.show(WindowInsets.Type.systemBars());
        if (Build.VERSION.SDK_INT >= 33 && back != null) {
            activity.getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(back);
            back = null;
        }
        content.setVisibility(View.VISIBLE);
        onChange.run();
    }

    void hideBars() {
        WindowInsetsController c = activity.getWindow().getInsetsController();
        if (c == null) return;
        c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        c.hide(WindowInsets.Type.systemBars());
    }

    // Giữ máy không tự ngủ khi đang che, vì ngủ có thể làm màn hình sau tắt theo.
    private void setWindow(float brightness, boolean keepOn) {
        Window window = activity.getWindow();
        WindowManager.LayoutParams params = window.getAttributes();
        params.screenBrightness = brightness;
        window.setAttributes(params);
        if (keepOn) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }
}
