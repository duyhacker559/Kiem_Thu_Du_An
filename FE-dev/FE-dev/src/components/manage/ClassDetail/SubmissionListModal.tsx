import { useState, useEffect } from 'react';
import { Modal, Table, Input, Button, Space, Empty, Tag, Tooltip, message } from 'antd';
import { SearchOutlined, LinkOutlined, ReloadOutlined, UserOutlined } from '@ant-design/icons';
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table';
import dayjs from 'dayjs';
import { getListExerciseInNotification } from '../../../api/classApi';
import type { ClassNotification } from '../../../types/class';
import type { SubmitExercise } from '../../../types/classQuiz';

interface Props {
    open: boolean;
    notification: ClassNotification | null;
    onClose: () => void;
}

const SubmissionListModal = ({ open, notification, onClose }: Props) => {
    const [loading, setLoading] = useState(false);
    const [submissions, setSubmissions] = useState<SubmitExercise[]>([]);
    const [searchString, setSearchString] = useState('');
    const [pagination, setPagination] = useState<TablePaginationConfig>({
        current: 1,
        pageSize: 10,
        total: 0,
    });

    const fetchSubmissions = async (page = 1, size = 10) => {
        if (!notification) return;
        
        setLoading(true);
        try {
            const response = await getListExerciseInNotification({
                notificationId: notification.id,
                searchString: searchString.trim() || undefined,
                page: page - 1,
                size,
            });

            if (response.data) {
                setSubmissions(response.data.content || []);
                setPagination({
                    current: (response.data.pageable?.pageNumber ?? 0) + 1,
                    pageSize: response.data.pageable?.pageSize ?? size,
                    total: response.data.totalElements ?? 0,
                });
            }
        } catch (error) {
            message.error('Lỗi khi lấy danh sách bài nộp');
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (open && notification) {
            setSearchString('');
            fetchSubmissions(1, pagination.pageSize || 10);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, notification?.id]);

    const handleSearch = () => {
        fetchSubmissions(1, pagination.pageSize || 10);
    };

    const handleTableChange = (p: TablePaginationConfig) => {
        fetchSubmissions(p.current || 1, p.pageSize || 10);
    };

    const columns: ColumnsType<SubmitExercise> = [
        {
            title: 'STT',
            key: 'index',
            width: 60,
            render: (_, __, index) => (pagination.current! - 1) * pagination.pageSize! + index + 1,
        },
        {
            title: 'Học sinh',
            key: 'student',
            width: 180,
            render: (_, record) => {
                const user = record.createdBy;
                const name = [user?.firstName, user?.lastName].filter(Boolean).join(' ');
                return (
                    <Space>
                        <UserOutlined />
                        <span>{name || 'N/A'}</span>
                    </Space>
                );
            },
        },
        {
            title: 'Link bài nộp',
            dataIndex: 'linkUrl',
            key: 'linkUrl',
            ellipsis: true,
            render: (url: string) => (
                <Tooltip title={url}>
                    <a href={url} target="_blank" rel="noopener noreferrer">
                        <LinkOutlined /> {url.length > 40 ? url.substring(0, 40) + '...' : url}
                    </a>
                </Tooltip>
            ),
        },
        {
            title: 'Thời gian nộp',
            dataIndex: 'createdAt',
            key: 'createdAt',
            width: 160,
            render: (date: string) => dayjs(date).format('DD/MM/YYYY HH:mm'),
        },
        {
            title: 'Trạng thái',
            key: 'status',
            width: 100,
            render: (_, record) => (
                <Tag color={record.isActive ? 'green' : 'default'}>
                    {record.isActive ? 'Đã nộp' : 'Đã hủy'}
                </Tag>
            ),
        },
    ];

    return (
        <Modal
            title={
                <span>
                    📝 Danh sách bài nộp
                    {notification && (
                        <span style={{ fontWeight: 'normal', fontSize: 14, marginLeft: 8 }}>
                            - {notification.description?.substring(0, 50)}
                            {notification.description && notification.description.length > 50 ? '...' : ''}
                        </span>
                    )}
                </span>
            }
            open={open}
            onCancel={onClose}
            footer={null}
            width={900}
            destroyOnClose
        >
            <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
                <Space>
                    <Input
                        placeholder="Tìm theo tên học sinh..."
                        prefix={<SearchOutlined />}
                        value={searchString}
                        onChange={(e) => setSearchString(e.target.value)}
                        onPressEnter={handleSearch}
                        style={{ width: 250 }}
                        allowClear
                    />
                    <Button onClick={handleSearch}>Tìm kiếm</Button>
                </Space>
                <Button
                    icon={<ReloadOutlined />}
                    onClick={() => fetchSubmissions(pagination.current || 1, pagination.pageSize || 10)}
                >
                    Làm mới
                </Button>
            </div>

            <Table<SubmitExercise>
                rowKey="id"
                loading={loading}
                columns={columns}
                dataSource={submissions}
                pagination={{
                    ...pagination,
                    showTotal: (total) => `Tổng ${total} bài nộp`,
                    showSizeChanger: true,
                    pageSizeOptions: ['10', '20', '50'],
                }}
                onChange={handleTableChange}
                locale={{
                    emptyText: <Empty description="Chưa có bài nộp nào" />,
                }}
                size="middle"
            />

            {notification?.toDate && (
                <div style={{ marginTop: 12, color: '#666' }}>
                    <strong>Hạn nộp:</strong> {dayjs(notification.toDate).format('DD/MM/YYYY HH:mm')}
                    {dayjs(notification.toDate).isBefore(dayjs()) && (
                        <Tag color="red" style={{ marginLeft: 8 }}>Đã hết hạn</Tag>
                    )}
                </div>
            )}
        </Modal>
    );
};

export default SubmissionListModal;
