package vn.rearpet.assistant;

import android.content.Context;

/** Thông báo của phần Android, theo ngôn ngữ người dùng chọn trong ứng dụng (vi, en, zh). */
final class Strings {
    private static final String PREFS = "prefs";
    private static final String KEY = "lang";

    private Strings() {}

    static void setLanguage(Context context, String lang) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY, lang).apply();
    }

    static String get(Context context, String id, Object... args) {
        String lang = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, "vi");
        int i = "en".equals(lang) ? 1 : "zh".equals(lang) ? 2 : 0;
        String[] row;
        switch (id) {
            case "tapTwice":
                row = new String[] {"Chạm hai lần để bật lại", "Double-tap to turn the screen back on", "双击恢复屏幕"};
                break;
            case "noBrowser":
                row = new String[] {"Không tìm thấy trình duyệt. Hãy tự mở %s", "No browser found. Please open %s yourself", "找不到浏览器，请自行打开 %s"};
                break;
            case "rearTimeout":
                row = new String[] {"Không mở được màn hình sau (quá thời gian chờ).", "Could not open the rear screen (timed out).", "无法打开背屏（超时）。"};
                break;
            case "noRear":
                row = new String[] {"Không thấy màn hình sau. Màn hình tìm được:%s", "No rear screen found. Displays found:%s", "未找到背屏。找到的屏幕：%s"};
                break;
            case "refused":
                row = new String[] {"Hệ thống từ chối: %s. Màn hình:%s", "The system refused: %s. Displays:%s", "系统拒绝：%s。屏幕：%s"};
                break;
            case "sent":
                row = new String[] {"Đã gửi lệnh mở trên màn hình %d. Hãy nhìn mặt sau. Màn hình:%s",
                        "Sent the open command to display %d. Look at the back of the phone. Displays:%s",
                        "已向屏幕 %d 发送打开命令，请看手机背面。屏幕：%s"};
                break;
            default:
                return id;
        }
        return String.format(row[i], args);
    }
}
