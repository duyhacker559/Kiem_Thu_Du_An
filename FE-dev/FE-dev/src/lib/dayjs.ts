// src/lib/dayjs.ts
// Cấu hình dayjs với các plugin cần thiết
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';

// Extend dayjs với UTC và timezone plugins
dayjs.extend(utc);
dayjs.extend(timezone);

// Hàm helper để format date theo định dạng BE yêu cầu
// Giữ nguyên thời gian người dùng nhập, không convert timezone
export const formatDateForApi = (date: dayjs.Dayjs): string => {
    // Format theo định dạng BE yêu cầu (giữ nguyên thời gian local)
    return date.format('YYYY-MM-DD HH:mm:ss');
};

// Hàm helper để parse date từ API (ISO format với timezone)
export const parseDateFromApi = (dateString: string): dayjs.Dayjs => {
    return dayjs(dateString);
};

export default dayjs;
