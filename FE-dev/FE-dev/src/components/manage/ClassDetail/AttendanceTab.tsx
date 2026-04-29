import { useState, useEffect, useCallback } from 'react';
import { Card, Table, Button, Tag, Space, Spin, Empty, Alert } from 'antd';
import { CheckCircleOutlined, CloseCircleOutlined, ClockCircleOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';

dayjs.extend(utc);
import type { Class } from '../../../types/class';
import type { OverviewStatistic } from '../../../types/attendance';
import { getOverviewStatisticService } from '../../../services/attendanceService';
import AttendanceModal from './AttendanceModal';
import useAuthStore from '../../../store/authStore';
import './AttendanceTab.css';

interface AttendanceTabProps {
    classData: Class;
}

const AttendanceTab = ({ classData }: AttendanceTabProps) => {
    const [statistics, setStatistics] = useState<OverviewStatistic[]>([]);
    const [loading, setLoading] = useState(false);
    const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });

    // Modal state
    const [modalVisible, setModalVisible] = useState(false);
    const [selectedSchedule, setSelectedSchedule] = useState<OverviewStatistic | null>(null);
    const [isCreateMode, setIsCreateMode] = useState(false);

    // Get user role from auth store
    const { user } = useAuthStore();
    const isTeacher = user?.role === 'teacher';

    const fetchStatistics = useCallback(async (page = 0, size = 10) => {
        setLoading(true);
        try {
            const response = await getOverviewStatisticService(classData.id, page, size);
            setStatistics(response.data.content);
            setPagination({
                current: response.data.pageable.pageNumber + 1,
                pageSize: response.data.pageable.pageSize,
                total: response.data.totalElements,
            });
        } catch (error) {
            console.error('Lỗi lấy thống kê điểm danh:', error);
        } finally {
            setLoading(false);
        }
    }, [classData.id]);

    useEffect(() => {
        fetchStatistics();
    }, [fetchStatistics]);

    const handleTableChange = (paginationConfig: any) => {
        fetchStatistics(paginationConfig.current - 1, paginationConfig.pageSize);
    };

    // Mở modal để ĐIỂM DANH MỚI (BE tự chọn buổi học khả dụng)
    const handleOpenCreateModal = () => {
        setSelectedSchedule(null);
        setIsCreateMode(true);
        setModalVisible(true);
    };

    // Mở modal để CHỈNH SỬA điểm danh của buổi học cụ thể
    const handleOpenEditModal = (record: OverviewStatistic) => {
        setSelectedSchedule(record);
        setIsCreateMode(false);
        setModalVisible(true);
    };

    const handleCloseModal = () => {
        setModalVisible(false);
        setSelectedSchedule(null);
        setIsCreateMode(false);
    };

    const handleAttendanceSuccess = () => {
        fetchStatistics(pagination.current - 1, pagination.pageSize);
    };

    const columns = [
        {
            title: 'Buổi học',
            dataIndex: 'title',
            key: 'title',
            render: (text: string) => <span className="schedule-title">{text}</span>,
        },
        {
            title: 'Thời gian',
            key: 'time',
            render: (_: any, record: OverviewStatistic) => (
                <Space direction="vertical" size={0}>
                    <span>{dayjs.utc(record.startAt).format('DD/MM/YYYY')}</span>
                    <span className="time-range">
                        {dayjs.utc(record.startAt).format('HH:mm')} - {dayjs.utc(record.endAt).format('HH:mm')}
                    </span>
                </Space>
            ),
        },
        {
            title: (
                <Space>
                    <CheckCircleOutlined style={{ color: '#52c41a' }} />
                    <span>Có mặt</span>
                </Space>
            ),
            dataIndex: 'present',
            key: 'present',
            align: 'center' as const,
            render: (value: number) => (
                <Tag color="success" className="stat-tag">{value}</Tag>
            ),
        },
        {
            title: (
                <Space>
                    <CloseCircleOutlined style={{ color: '#ff4d4f' }} />
                    <span>Vắng</span>
                </Space>
            ),
            dataIndex: 'absent',
            key: 'absent',
            align: 'center' as const,
            render: (value: number) => (
                <Tag color="error" className="stat-tag">{value}</Tag>
            ),
        },
        {
            title: (
                <Space>
                    <ClockCircleOutlined style={{ color: '#faad14' }} />
                    <span>Muộn</span>
                </Space>
            ),
            dataIndex: 'late',
            key: 'late',
            align: 'center' as const,
            render: (value: number) => (
                <Tag color="warning" className="stat-tag">{value}</Tag>
            ),
        },
        {
            title: 'Thao tác',
            key: 'action',
            align: 'center' as const,
            render: (_: any, record: OverviewStatistic) => (
                <Button
                    type="default"
                    icon={<EditOutlined />}
                    onClick={() => handleOpenEditModal(record)}
                    disabled={!isTeacher}
                    title={!isTeacher ? 'Chỉ giáo viên mới có quyền chỉnh sửa điểm danh' : ''}
                >
                    Chỉnh sửa
                </Button>
            ),
        },
    ];

    return (
        <Card className="attendance-tab-card">
            {/* Header với nút Điểm danh chính */}
            <div className="attendance-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h3 style={{ margin: 0 }}>📊 Thống kê điểm danh theo buổi học</h3>
                <Button
                    type="primary"
                    size="large"
                    icon={<PlusOutlined />}
                    onClick={handleOpenCreateModal}
                    disabled={!isTeacher}
                    title={!isTeacher ? 'Chỉ giáo viên mới có quyền điểm danh' : ''}
                >
                    Điểm danh buổi học hiện tại
                </Button>
            </div>

            {/* Thông báo hướng dẫn */}
            <Alert
                type="info"
                showIcon
                message="Hướng dẫn điểm danh"
                description={
                    <ul style={{ margin: 0, paddingLeft: 20 }}>
                        <li><strong>Điểm danh buổi học hiện tại:</strong> Hệ thống sẽ tự động tìm buổi học đang diễn ra hoặc sắp diễn ra (trong khoảng 2 giờ trước/sau).</li>
                        <li><strong>Chỉnh sửa:</strong> Xem lại và sửa điểm danh của buổi học đã qua.</li>
                    </ul>
                }
                style={{ marginBottom: 16 }}
            />

            <Spin spinning={loading}>
                {statistics.length > 0 ? (
                    <Table
                        columns={columns}
                        dataSource={statistics}
                        rowKey="scheduleId"
                        pagination={{
                            ...pagination,
                            showSizeChanger: true,
                            showTotal: (total) => `Tổng ${total} buổi học`,
                        }}
                        onChange={handleTableChange}
                    />
                ) : (
                    <Empty
                        description="Chưa có lịch học nào được điểm danh"
                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                    />
                )}
            </Spin>

            {/* Modal điểm danh */}
            <AttendanceModal
                visible={modalVisible}
                onClose={handleCloseModal}
                schedule={selectedSchedule}
                classId={classData.id}
                onSuccess={handleAttendanceSuccess}
                isCreateMode={isCreateMode}
            />
        </Card>
    );
};

export default AttendanceTab;
