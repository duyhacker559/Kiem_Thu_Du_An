import { useState, useEffect, useCallback, useMemo } from 'react';
import { Card, Table, Tag, Space, Spin, Empty, Button, Tooltip, message } from 'antd';
import {
    ReloadOutlined,
    CheckCircleOutlined,
    CloseCircleOutlined,
    ClockCircleOutlined,
    FileTextOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import type { Class } from '../../../types/class';
import type {
    OverviewStudentSubmit,
    StudentQuizSubmitInfo,
} from '../../../types/classQuiz';
import type { OverviewStudentAttendance } from '../../../types/class';
import {
    getOverviewStudentSubmitInClass,
    getOverviewStudentAttendance,
} from '../../../api/classApi';
import './ClassOverviewTab.css';

interface ClassOverviewTabProps {
    classData: Class;
}

// Merged data structure for table rows
interface MergedStudentData {
    key: number;
    studentId: number;
    fullName: string;
    email: string;
    code: string;
    // Attendance
    present: number;
    absent: number;
    late: number;
    // Quizzes
    quizzes: StudentQuizSubmitInfo[];
}

// All unique quiz titles from the class
interface QuizColumnInfo {
    idQuiz: number;
    titleQuiz: string;
}

const ClassOverviewTab = ({ classData }: ClassOverviewTabProps) => {
    const [loading, setLoading] = useState(false);
    const [mergedData, setMergedData] = useState<MergedStudentData[]>([]);
    const [quizColumns, setQuizColumns] = useState<QuizColumnInfo[]>([]);

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            // Fetch both APIs in parallel
            const [quizResponse, attendanceResponse] = await Promise.all([
                getOverviewStudentSubmitInClass(classData.id),
                getOverviewStudentAttendance(classData.id),
            ]);

            const quizData = quizResponse.data.content;
            const attendanceData = attendanceResponse.data.content;

            // Extract all unique quiz columns from the first student's data
            // (assuming all students have the same quizzes)
            if (quizData.length > 0 && quizData[0].quizSubmit.length > 0) {
                const quizzes = quizData[0].quizSubmit.map((q) => ({
                    idQuiz: q.idQuiz,
                    titleQuiz: q.titleQuiz,
                }));
                setQuizColumns(quizzes);
            } else {
                setQuizColumns([]);
            }

            // Merge data by matching email (since quiz API uses userResponse.email)
            const merged: MergedStudentData[] = quizData.map(
                (student: OverviewStudentSubmit, index: number) => {
                    // Find matching attendance record
                    const attendance = attendanceData.find(
                        (a: OverviewStudentAttendance) =>
                            a.studentId === student.userResponse.id ||
                            a.studentEmail?.toLowerCase() ===
                                `${student.userResponse.firstName?.toLowerCase()}.${student.userResponse.lastName?.toLowerCase()}@email.com`
                    );

                    return {
                        key: student.userResponse.id || index,
                        studentId: student.userResponse.id,
                        fullName: `${student.userResponse.lastName || ''} ${student.userResponse.firstName || ''}`.trim(),
                        email: attendance?.studentEmail || '',
                        code: student.userResponse.code || '',
                        present: attendance?.present ?? 0,
                        absent: attendance?.absent ?? 0,
                        late: attendance?.late ?? 0,
                        quizzes: student.quizSubmit,
                    };
                }
            );

            setMergedData(merged);
        } catch (error) {
            console.error('Lỗi khi tải dữ liệu tổng quan:', error);
            message.error('Không thể tải dữ liệu tổng quan');
        } finally {
            setLoading(false);
        }
    }, [classData.id]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Render score cell with color coding based on des (Hợp lệ/Vi phạm/Chưa làm)
    const renderScoreCell = (quiz: StudentQuizSubmitInfo | undefined) => {
        // Chưa làm bài
        if (!quiz || quiz.des === 'Chưa làm' || quiz.score === null) {
            return (
                <Tooltip title="Chưa làm bài">
                    <Tag color="default" className="score-tag not-submitted">
                        —
                    </Tag>
                </Tooltip>
            );
        }

        const score = quiz.score;
        const isValid = quiz.des === 'Hợp lệ';
        const isViolation = quiz.des === 'Vi phạm';
        
        // Determine color based on des field
        let color: string;
        let className: string;
        if (isViolation) {
            color = 'red';
            className = 'violation';
        } else if (isValid) {
            color = 'green';
            className = 'valid';
        } else {
            // Default for other cases
            color = 'blue';
            className = 'default';
        }

        const tooltipText = `Điểm: ${score.toFixed(1)} | Trạng thái: ${quiz.des}`;

        return (
            <Tooltip title={tooltipText}>
                <Tag color={color} className={`score-tag ${className}`}>
                    {score.toFixed(1)}
                </Tag>
            </Tooltip>
        );
    };


    // Build dynamic columns
    const columns: ColumnsType<MergedStudentData> = useMemo(() => {
        // Fixed columns
        const fixedColumns: ColumnsType<MergedStudentData> = [
            {
                title: 'STT',
                dataIndex: 'index',
                key: 'index',
                width: 60,
                fixed: 'left',
                render: (_, __, index) => index + 1,
            },
            {
                title: 'Họ và tên',
                dataIndex: 'fullName',
                key: 'fullName',
                width: 180,
                fixed: 'left',
                ellipsis: true,
                render: (text) => <strong>{text}</strong>,
            },
            {
                title: 'Email',
                dataIndex: 'email',
                key: 'email',
                width: 200,
                ellipsis: true,
            },
            {
                title: 'Mã SV',
                dataIndex: 'code',
                key: 'code',
                width: 100,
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
                width: 100,
                align: 'center',
                render: (value) => <Tag color="success">{value}</Tag>,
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
                width: 90,
                align: 'center',
                render: (value) => <Tag color="error">{value}</Tag>,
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
                width: 90,
                align: 'center',
                render: (value) => <Tag color="warning">{value}</Tag>,
            },
        ];

        // Dynamic quiz columns
        const dynamicQuizColumns: ColumnsType<MergedStudentData> = quizColumns.map(
            (quiz, index) => ({
                title: (
                    <Tooltip title={quiz.titleQuiz}>
                        <Space>
                            <FileTextOutlined />
                            <span className="quiz-column-title">
                                {quiz.titleQuiz.length > 15
                                    ? `${quiz.titleQuiz.substring(0, 15)}...`
                                    : quiz.titleQuiz}
                            </span>
                        </Space>
                    </Tooltip>
                ),
                dataIndex: ['quizzes', index],
                key: `quiz_${quiz.idQuiz}`,
                width: 120,
                align: 'center' as const,
                render: (_: unknown, record: MergedStudentData) => {
                    const quizInfo = record.quizzes.find((q) => q.idQuiz === quiz.idQuiz);
                    return renderScoreCell(quizInfo);
                },
            })
        );

        return [...fixedColumns, ...dynamicQuizColumns];
    }, [quizColumns]);

    // Calculate table scroll width
    const scrollX = useMemo(() => {
        const fixedWidth = 60 + 180 + 200 + 100 + 100 + 90 + 90; // STT + Name + Email + Code + Present + Absent + Late
        const quizWidth = quizColumns.length * 120;
        return fixedWidth + quizWidth;
    }, [quizColumns]);

    return (
        <Card className="overview-tab-card">
            {/* Header */}
            <div
                className="overview-header"
                style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 16,
                }}
            >
                <h3 style={{ margin: 0 }}>Tổng quan học viên</h3>
                <Button icon={<ReloadOutlined />} onClick={fetchData} loading={loading}>
                    Làm mới
                </Button>
            </div>

            {/* Summary info */}
            <div className="overview-summary" style={{ marginBottom: 16 }}>
                <Space size="large">
                    <span>
                        <strong>Tổng học viên:</strong> {mergedData.length}
                    </span>
                    <span>
                        <strong>Số bài kiểm tra:</strong> {quizColumns.length}
                    </span>
                </Space>
            </div>

            <Spin spinning={loading}>
                {mergedData.length > 0 ? (
                    <Table
                        className="overview-table"
                        columns={columns}
                        dataSource={mergedData}
                        rowKey="key"
                        pagination={{
                            showSizeChanger: true,
                            showTotal: (total) => `Tổng ${total} học viên`,
                            defaultPageSize: 20,
                        }}
                        scroll={{ x: scrollX }}
                        size="middle"
                        bordered
                    />
                ) : (
                    <Empty
                        description="Chưa có dữ liệu học viên"
                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                    />
                )}
            </Spin>
        </Card>
    );
};

export default ClassOverviewTab;
