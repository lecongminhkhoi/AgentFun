package vn.rearpet.assistant;

import android.Manifest;
import android.app.ActivityOptions;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Point;
import android.hardware.display.DisplayManager;
import android.os.Bundle;
import android.view.Display;
import android.view.View;
import android.view.WindowInsets;
import android.graphics.Insets;

import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

/** Màn hình chính: cấp quyền micro, nhập API key, căn chỉnh và đưa trợ lý ra mặt sau. */
public class MainActivity extends WebActivity {
    private Blackout blackout;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        load("");
        // Khi che màn hình thì tạm dừng trang ở mặt trước; mặt sau là trang riêng nên vẫn chạy.
        blackout = new Blackout(this, web, () -> {
            if (blackout.active()) web.onPause();
            else web.onResume();
        });
        // Android mới vẽ tràn dưới thanh trạng thái, nên chừa lề cho thanh hệ thống và bàn phím.
        View root = findViewById(android.R.id.content);
        root.setBackgroundColor(0xFF0B0F17);
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            Insets i = insets.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            v.setPadding(i.left, i.top, i.right, i.bottom);
            return WindowInsets.CONSUMED;
        });
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[] {Manifest.permission.RECORD_AUDIO}, 1);
        }
    }

    // Được gọi từ luồng JavaScript, nên chuyển sang luồng giao diện rồi chờ kết quả.
    @Override
    protected String openRear(boolean darkenFront) {
        final String[] result = {Strings.get(this, "rearTimeout")};
        CountDownLatch done = new CountDownLatch(1);
        runOnUiThread(() -> {
            result[0] = launchRear(darkenFront);
            done.countDown();
        });
        try {
            done.await(3, TimeUnit.SECONDS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
        return result[0];
    }

    private String launchRear(boolean darkenFront) {
        DisplayManager manager = getSystemService(DisplayManager.class);
        StringBuilder found = new StringBuilder();
        Display rear = null;
        for (Display d : manager.getDisplays()) {
            Point size = new Point();
            d.getRealSize(size);
            found.append(" [").append(d.getDisplayId()).append(": ")
                    .append(size.x).append('x').append(size.y).append(']');
            if (rear == null && d.getDisplayId() != Display.DEFAULT_DISPLAY) rear = d;
        }
        if (rear == null) return Strings.get(this, "noRear", found);

        Intent intent = new Intent(this, RearActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        ActivityOptions options = ActivityOptions.makeBasic().setLaunchDisplayId(rear.getDisplayId());
        try {
            startActivity(intent, options.toBundle());
        } catch (RuntimeException e) {
            return Strings.get(this, "refused", e.getMessage(), found);
        }
        if (darkenFront) blackout.show();
        // HyperOS có thể chặn mà không báo lỗi, nên người dùng cần nhìn mặt sau để xác nhận.
        return Strings.get(this, "sent", rear.getDisplayId(), found);
    }

    @Override
    public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused && blackout.active()) blackout.hideBars();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (blackout.active()) web.onPause();
    }

    // Rời ứng dụng (về Home, bấm nguồn) thì bỏ lớp che để lần sau mở lại thấy bình thường.
    @Override
    protected void onStop() {
        blackout.hide();
        super.onStop();
    }
}
