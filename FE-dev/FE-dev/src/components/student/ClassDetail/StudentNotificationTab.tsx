import { useEffect, useMemo, useState } from 'react';
import {
    Button,
    DatePicker,
    Input,
    Modal,
    Space,
    Table,
    Tag,
    Typography,
    Tooltip,
    message,
} from 'antd';
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table';
import {
    StarFilled,
    EyeOutlined,
    DownloadOutlined,
    UploadOutlined,
    EditOutlined,
    DeleteOutlined,
    LinkOutlined,
    ClockCircleOutlined,
    CheckCircleOutlined,
    FileSearchOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import type { Class, ClassNotification, AttachDocumentClass } from '../../../types/class';
import {
    getListNotificationInClass,
    submitExercise,
    updateExercise,
    cancelExercise,
    // getExerciseDetail,
} from '../../../api/classApi';
import type { SubmitExercise } from '../../../types/classQuiz';
import SubmissionListModal from '../../manage/ClassDetail/SubmissionListModal';
import './StudentNotificationTab.css';

const { Search } = Input;
const { RangePicker } = DatePicker;
const { Text } = Typography;

interface Props {
    classData: Class;
}

const getFileName = (url: string) => {
    try {
        const u = new URL(url);
        return decodeURIComponent(u.pathname.split('/').pop() || 'Tệp');
    } catch {
        return url.split('/').pop() || 'Tệp';
    }
};

const StudentNotificationTab = ({ classData }: Props) => {
    const [loading, setLoading] = useState(false);
    const [items, setItems] = useState<ClassNotification[]>([]);
    const [pagination, setPagination] = useState<TablePaginationConfig>({
        current: 1,
        pageSize: 20,
        total: 0,
    });

    const [searchString, setSearchString] = useState<string>('');
    const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs] | null>(null);

    // Submit modal state
    const [submitModalOpen, setSubmitModalOpen] = useState(false);
    const [selectedNotification, setSelectedNotification] = useState<ClassNotification | null>(null);
    const [linkUrl, setLinkUrl] = useState('');
    const [isEditing, setIsEditing] = useState(false);
    const [currentSubmitId, setCurrentSubmitId] = useState<number | null>(null);
    const [submitting, setSubmitting] = useState(false);

    // Track user's submissions for each notification
    const [mySubmissions, setMySubmissions] = useState<Map<number, SubmitExercise>>(new Map());

    // Submission list modal state
    const [submissionModalOpen, setSubmissionModalOpen] = useState(false);
    const [submissionNotification, setSubmissionNotification] = useState<ClassNotification | null>(null);

    const fetchList = async (page = 1, size = 20) => {
        setLoading(true);
        try {
            const response = await getListNotificationInClass({
                classId: classData.id,
                searchString: searchString?.trim() || undefined,
                fromDate: dateRange?.[0] ? dateRange[0].format('YYYY-MM-DD HH:mm:ss') : undefined,
                toDate: dateRange?.[1] ? dateRange[1].format('YYYY-MM-DD HH:mm:ss') : undefined,
                page: page - 1,
                size,
            });
            const data = response.data;
            // Sort: pinned first, then by createdAt
            const sorted = [...(data.content || [])].sort((a, b) => {
                if (a.isPin !== b.isPin) return a.isPin ? -1 : 1;
                return dayjs(b.createdAt).valueOf() - dayjs(a.createdAt).valueOf();
            });
            setItems(sorted);
            setPagination({
                current: (data.pageable?.pageNumber ?? 0) + 1,
                pageSize: data.pageable?.pageSize ?? size,
                total: data.totalElements ?? sorted.length,
            });
        } catch (error) {
            console.error('Error fetching notifications:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchList(1, pagination.pageSize || 20);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [classData.id, searchString, dateRange?.[0]?.valueOf(), dateRange?.[1]?.valueOf()]);

    const getDeadlineStatus = (toDate: string | null) => {
        if (!toDate) return null;
        const deadline = dayjs(toDate);
        const now = dayjs();
        const diff = deadline.diff(now, 'hour');

        if (diff < 0) return { color: 'red', text: 'Đã hết hạn', isOverdue: true };
        if (diff < 24) return { color: 'orange', text: `Còn ${diff} giờ`, isOverdue: false };
        if (diff < 72) return { color: 'gold', text: `Còn ${Math.floor(diff / 24)} ngày`, isOverdue: false };
        return { color: 'green', text: deadline.format('DD/MM/YYYY HH:mm'), isOverdue: false };
    };

    const openSubmitModal = (notification: ClassNotification, edit = false, submitId?: number, existingUrl?: string) => {
        setSelectedNotification(notification);
        setIsEditing(edit);
        setCurrentSubmitId(submitId ?? null);
        setLinkUrl(existingUrl || '');
        setSubmitModalOpen(true);
    };

    const handleSubmit = async () => {
        if (!selectedNotification || !linkUrl.trim()) {
            message.warning('Vui lòng nhập link bài nộp');
            return;
        }

        setSubmitting(true);
        try {
            if (isEditing && currentSubmitId) {
                await updateExercise({
                    submitId: currentSubmitId,
                    linkUrl: linkUrl.trim(),
                });
                message.success('Cập nhật bài nộp thành công!');
            } else {
                await submitExercise({
                    notificationId: selectedNotification.id,
                    linkUrl: linkUrl.trim(),
                });
                message.success('Nộp bài thành công!');
            }
            setSubmitModalOpen(false);
            setLinkUrl('');
            setSelectedNotification(null);
            fetchList(pagination.current || 1, pagination.pageSize || 20);
        } catch (error) {
            message.error('Có lỗi xảy ra, vui lòng thử lại');
            console.error(error);
        } finally {
            setSubmitting(false);
        }
    };

    const handleCancelSubmission = (submitId: number) => {
        Modal.confirm({
            title: 'Xác nhận hủy nộp bài',
            content: 'Bạn có chắc chắn muốn hủy bài đã nộp? Hành động này không thể hoàn tác.',
            okText: 'Hủy nộp',
            cancelText: 'Đóng',
            okButtonProps: { danger: true },
            onOk: async () => {
                try {
                    await cancelExercise({ submitId });
                    message.success('Đã hủy bài nộp');
                    // Remove from local state
                    setMySubmissions(prev => {
                        const next = new Map(prev);
                        for (const [key, val] of next) {
                            if (val.id === submitId) next.delete(key);
                        }
                        return next;
                    });
                    fetchList(pagination.current || 1, pagination.pageSize || 20);
                } catch (error) {
                    message.error('Có lỗi xảy ra');
                    console.error(error);
                }
            },
        });
    };

    const columns: ColumnsType<ClassNotification> = useMemo(
        () => [
            {
                title: 'Nội dung',
                dataIndex: 'description',
                key: 'description',
                width: 250,
                ellipsis: { showTitle: false },
                render: (text: string, record) => (
                    <div className="desc-cell" title={text}>
                        {record.isPin ? <StarFilled className="pinned-star" style={{ color: '#faad14', marginRight: 4 }} /> : null}
                        <span>{text}</span>
                    </div>
                ),
            },
            {
                title: 'Loại',
                dataIndex: 'typeNotification',
                key: 'typeNotification',
                width: 120,
                render: (v: string) => {
                    const colorMap: Record<string, string> = {
                        Notification: 'default',
                        Exercise: 'blue',
                        Exam: 'purple',
                    };
                    return <Tag color={colorMap[v] || 'default'}>{v}</Tag>;
                },
            },
            {
                title: 'Hạn nộp',
                key: 'deadline',
                width: 160,
                render: (_, r) => {
                    if (r.typeNotification !== 'Exercise' || !r.toDate) return <span>-</span>;
                    const status = getDeadlineStatus(r.toDate);
                    if (!status) return <span>-</span>;
                    return (
                        <Tag color={status.color} icon={<ClockCircleOutlined />}>
                            {status.text}
                        </Tag>
                    );
                },
            },
            {
                title: 'Tệp đính kèm',
                key: 'attachments',
                width: 250,
                render: (_, r) => {
                    const docs = r.attachDocumentClasses || [];
                    const urls = docs.map((a: AttachDocumentClass) => a?.linkUrl).filter(Boolean);
                    return urls.length ? (
                        <Space wrap size={[4, 4]}>
                            {urls.map((u: string, idx: number) => (
                                <span key={idx} className="file-chip" title={u}>
                                    <a href={u} target="_blank" rel="noreferrer" className="file-open">
                                        <EyeOutlined /> {getFileName(u)}
                                    </a>
                                    <a href={u} download className="file-download" title="Tải xuống">
                                        <DownloadOutlined />
                                    </a>
                                </span>
                            ))}
                        </Space>
                    ) : (
                        <span style={{ color: '#999' }}>-</span>
                    );
                },
            },
            {
                title: 'Người đăng',
                key: 'createdBy',
                width: 150,
                render: (_, r) => {
                    const u = r.createdBy;
                    const name = [u?.firstName, u?.lastName].filter(Boolean).join(' ');
                    return name || '-';
                },
            },
            {
                title: 'Ngày đăng',
                dataIndex: 'createdAt',
                key: 'createdAt',
                width: 140,
                render: (v: string) => dayjs(v).format('DD/MM/YYYY HH:mm'),
            },
            {
                title: 'Thao tác',
                key: 'action',
                width: 180,
                fixed: 'right',
                render: (_, record) => {
                    // Only show actions for Exercise type
                    if (record.typeNotification !== 'Exercise') {
                        return <span style={{ color: '#999' }}>-</span>;
                    }

                    const deadlineStatus = getDeadlineStatus(record.toDate);
                    const isOverdue = deadlineStatus?.isOverdue ?? false;
                    const submission = mySubmissions.get(record.id);

                    if (submission && submission.isActive) {
                        // Already submitted
                        return (
                            <Space>
                                <Tooltip title="Đã nộp bài">
                                    <Tag color="green" icon={<CheckCircleOutlined />}>Đã nộp</Tag>
                                </Tooltip>
                                {!isOverdue && (
                                    <>
                                        <Tooltip title="Sửa bài nộp">
                                            <Button
                                                type="text"
                                                size="small"
                                                icon={<EditOutlined />}
                                                onClick={() => openSubmitModal(record, true, submission.id, submission.linkUrl)}
                                            />
                                        </Tooltip>
                                        <Tooltip title="Hủy nộp">
                                            <Button
                                                type="text"
                                                size="small"
                                                danger
                                                icon={<DeleteOutlined />}
                                                onClick={() => handleCancelSubmission(submission.id)}
                                            />
                                        </Tooltip>
                                        <Tooltip title="Xem bài nộp">
                                            <Button
                                                type="text"
                                                size="small"
                                                icon={<FileSearchOutlined />}
                                                onClick={() => {
                                                    setSubmissionNotification(record);
                                                    setSubmissionModalOpen(true);
                                                }}
                                            />
                                        </Tooltip>
                                    </>
                                )}
                            </Space>
                        );
                    }

                    // Not submitted yet
                    return (
                        <Space>
                            <Button
                                type="primary"
                                size="small"
                                icon={<UploadOutlined />}
                                onClick={() => openSubmitModal(record)}
                                disabled={isOverdue}
                            >
                                Nộp bài
                            </Button>
                            <Tooltip title="Xem bài nộp">
                                <Button
                                    type="text"
                                    size="small"
                                    icon={<FileSearchOutlined />}
                                    onClick={() => {
                                        setSubmissionNotification(record);
                                        setSubmissionModalOpen(true);
                                    }}
                                />
                            </Tooltip>
                        </Space>
                    );
                },
            },
        ],
        [mySubmissions, pagination.current, pagination.pageSize]
    );

    const handleTableChange = (p: TablePaginationConfig) => {
        fetchList(p.current || 1, p.pageSize || 20);
    };

    return (
        <div className="student-notification-tab">
            <div className="notification-toolbar">
                <Space wrap>
                    <Search
                        allowClear
                        placeholder="Tìm theo nội dung..."
                        onSearch={(v) => setSearchString(v)}
                        onChange={(e) => !e.target.value && setSearchString('')}
                        style={{ width: 280 }}
                    />
                    <RangePicker
                        showTime
                        format="YYYY-MM-DD HH:mm:ss"
                        onChange={(vals) => setDateRange(vals as [dayjs.Dayjs, dayjs.Dayjs] | null)}
                        allowClear
                        placeholder={['Từ ngày', 'Đến ngày']}
                    />
                </Space>
            </div>

            <Table<ClassNotification>
                rowKey="id"
                size="middle"
                loading={loading}
                columns={columns}
                dataSource={items}
                pagination={{
                    ...pagination,
                    showTotal: (total) => `Tổng ${total} thông báo`,
                    showSizeChanger: true,
                }}
                onChange={handleTableChange}
                scroll={{ x: 'max-content' }}
                sticky
            />

            {/* Submit Modal */}
            <Modal
                title={isEditing ? '✏️ Sửa bài nộp' : '📤 Nộp bài tập'}
                open={submitModalOpen}
                onCancel={() => {
                    setSubmitModalOpen(false);
                    setLinkUrl('');
                    setSelectedNotification(null);
                }}
                onOk={handleSubmit}
                confirmLoading={submitting}
                okText={isEditing ? 'Cập nhật' : 'Nộp bài'}
                cancelText="Hủy"
                width={560}
            >
                {selectedNotification && (
                    <div style={{ marginBottom: 16 }}>
                        <Text strong>Bài tập:</Text>
                        <p style={{ marginTop: 4 }}>{selectedNotification.description}</p>
                        {selectedNotification.toDate && (
                            <p>
                                <Text type="secondary">
                                    <ClockCircleOutlined style={{ marginRight: 4 }} />
                                    Hạn nộp: {dayjs(selectedNotification.toDate).format('DD/MM/YYYY HH:mm')}
                                </Text>
                            </p>
                        )}
                    </div>
                )}
                <Input
                    size="large"
                    placeholder="Nhập link bài nộp (Google Drive, Dropbox, OneDrive...)"
                    prefix={<LinkOutlined />}
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                />
                <Text type="secondary" style={{ display: 'block', marginTop: 8, fontSize: 12 }}>
                    💡 Đảm bảo link có quyền truy cập công khai hoặc chia sẻ với giáo viên
                </Text>
            </Modal>

            {/* Submission List Modal - View student's own submissions */}
            <SubmissionListModal
                open={submissionModalOpen}
                notification={submissionNotification}
                onClose={() => {
                    setSubmissionModalOpen(false);
                    setSubmissionNotification(null);
                }}
            />
        </div>
    );
};

export default StudentNotificationTab;
