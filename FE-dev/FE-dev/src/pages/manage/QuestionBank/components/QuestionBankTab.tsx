/* eslint-disable @typescript-eslint/no-explicit-any */
// pages/manage/QuestionBank/components/QuestionBankTab.tsx
import { useState, useCallback, useEffect } from 'react';
import {
    Table,
    Button,
    Input,
    Form,
    Modal,
    Switch,
    Space,
    Drawer,
    Descriptions,
    Tag,
    Upload,
    Spin,
    List,
    Card,
    Checkbox,
    Radio,
    Select,
    Divider,
    Collapse,
} from 'antd';
import {
    PlusOutlined,
    SearchOutlined,
    EyeOutlined,
    EditOutlined,
    UploadOutlined,
    FileTextOutlined,
    RobotOutlined,
    SwapOutlined,
    DeleteOutlined,
} from '@ant-design/icons';
import {
    filterQuestionBanksService,
    createQuestionBankService,
    updateQuestionBankService,
    getQuestionBankByIdService,
    uploadFileToCloudService,
    analysisQuestionService,
    createQuestionBankFromAIService,
    addQuestionToBankService,
    filterRangeTopicsService,
    filterScoreScalesService,
    removeQuestionFromBankService,
} from '../../../../services/questionBankService';
import { convertBankToQuizService } from '../../../../services/quizService';
import type {
    QuestionBank,
    QuestionBankCreateRequest,
    QuestionBankUpdateRequest,
    Question,
    QuestionRequest,
    AnswerRequest,
    RangeTopic,
    ScoreScale,
} from '../../../../types/questionBank';
import type { SortOrder } from 'antd/es/table/interface';
import type { UploadFile } from 'antd/es/upload/interface';

// Constants for answer options
const MIN_ANSWER_OPTIONS = 2;
const DEFAULT_ANSWER_OPTIONS = 4;

// Helper function to create default answer options
const createDefaultAnswers = (): AnswerRequest[] => {
    return Array.from({ length: DEFAULT_ANSWER_OPTIONS }, () => ({
        content: '',
        correct: false,
    }));
};

const QuestionBankTab = () => {
    const [form] = Form.useForm();
    const [createForm] = Form.useForm();
    const [editForm] = Form.useForm();
    const [aiForm] = Form.useForm();
    const [addQuestionForm] = Form.useForm();

    // State for table data
    const [loading, setLoading] = useState(false);
    const [questionBanks, setQuestionBanks] = useState<QuestionBank[]>([]);
    const [currentPage, setCurrentPage] = useState(0);
    const [pageSize, setPageSize] = useState(10);
    const [totalElements, setTotalElements] = useState(0);
    const [sortField, setSortField] = useState<string | null>(null);
    const [sortOrder, setSortOrder] = useState<SortOrder | undefined>(undefined);

    // State for modals/drawers
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isDetailDrawerOpen, setIsDetailDrawerOpen] = useState(false);
    const [isAIModalOpen, setIsAIModalOpen] = useState(false);
    const [selectedQuestionBank, setSelectedQuestionBank] = useState<QuestionBank | null>(null);
    const [modalLoading, setModalLoading] = useState(false);

    // State for AI analysis
    const [fileList, setFileList] = useState<UploadFile[]>([]);
    const [uploadLoading, setUploadLoading] = useState(false);
    const [analysisLoading, setAnalysisLoading] = useState(false);
    const [analyzedQuestions, setAnalyzedQuestions] = useState<Question[]>([]);
    const [uploadedUrl, setUploadedUrl] = useState<string>('');

    // State for questions in edit modal
    const [editQuestions, setEditQuestions] = useState<Question[]>([]);

    // State for add question feature in edit modal
    const [isAddQuestionExpanded, setIsAddQuestionExpanded] = useState(false);
    const [addQuestionAnswers, setAddQuestionAnswers] = useState<AnswerRequest[]>(createDefaultAnswers());
    const [addQuestionCorrectIndex, setAddQuestionCorrectIndex] = useState<number>(0);
    const [addQuestionLoading, setAddQuestionLoading] = useState(false);
    const [rangeTopics, setRangeTopics] = useState<RangeTopic[]>([]);
    const [scoreScales, setScoreScales] = useState<ScoreScale[]>([]);

    // ==================== AI Question Edit Handlers ====================
    
    // Update question content in AI analysis result
    const handleUpdateAnalyzedQuestionContent = (index: number, content: string) => {
        setAnalyzedQuestions(prev => {
            const updated = [...prev];
            updated[index] = { ...updated[index], questionContent: content };
            return updated;
        });
    };

    // Update answer content in AI analysis result
    const handleUpdateAnalyzedAnswerContent = (questionIndex: number, answerIndex: number, content: string) => {
        setAnalyzedQuestions(prev => {
            const updated = [...prev];
            const question = { ...updated[questionIndex] };
            const answers = [...(question.answers || [])];
            answers[answerIndex] = { ...answers[answerIndex], content };
            question.answers = answers;
            updated[questionIndex] = question;
            return updated;
        });
    };

    // Set correct answer in AI analysis result
    const handleSetAnalyzedCorrectAnswer = (questionIndex: number, answerIndex: number) => {
        setAnalyzedQuestions(prev => {
            const updated = [...prev];
            const question = { ...updated[questionIndex] };
            const answers = (question.answers || []).map((ans, idx) => ({
                ...ans,
                correct: idx === answerIndex
            }));
            question.answers = answers;
            updated[questionIndex] = question;
            return updated;
        });
    };

    // Update explanation in AI analysis result
    const handleUpdateAnalyzedExplanation = (questionIndex: number, field: 'explanationVietnamese' | 'explanationEnglish', value: string) => {
        setAnalyzedQuestions(prev => {
            const updated = [...prev];
            const question = { ...updated[questionIndex] };
            question.explanation = {
                ...question.explanation,
                [field]: value
            };
            updated[questionIndex] = question;
            return updated;
        });
    };

    // Delete question from AI analysis result
    const handleDeleteAnalyzedQuestion = (index: number) => {
        Modal.confirm({
            title: 'Xác nhận xóa',
            content: 'Bạn có chắc muốn xóa câu hỏi này khỏi kết quả phân tích?',
            okText: 'Xóa',
            okType: 'danger',
            cancelText: 'Hủy',
            onOk: () => {
                setAnalyzedQuestions(prev => prev.filter((_, i) => i !== index));
            },
        });
    };

    // Update category in AI analysis result
    const handleUpdateAnalyzedCategory = (index: number, category: string) => {
        setAnalyzedQuestions(prev => {
            const updated = [...prev];
            updated[index] = { ...updated[index], category };
            return updated;
        });
    };

    // Update difficulty in AI analysis result
    const handleUpdateAnalyzedDifficulty = (index: number, difficulty: string) => {
        setAnalyzedQuestions(prev => {
            const updated = [...prev];
            updated[index] = { ...updated[index], difficulty };
            return updated;
        });
    };

    // Fetch question banks
    const fetchQuestionBanks = useCallback(
        async (
            searchString: string | null = null,
            page: number = 0,
            size: number = 10,
            sort: string[] = []
        ) => {
            setLoading(true);
            try {
                const response = await filterQuestionBanksService(
                    { searchString: searchString || undefined },
                    { page, size, sort }
                );
                setQuestionBanks(response.data.content);
                setTotalElements(response.data.totalElements);
                setCurrentPage(response.data.pageable.pageNumber);
            } catch (error) {
                console.error('Error fetching question banks:', error);
            } finally {
                setLoading(false);
            }
        },
        []
    );

    useEffect(() => {
        fetchQuestionBanks();
    }, [fetchQuestionBanks]);

    // Fetch dropdown data for add question feature
    useEffect(() => {
        const fetchDropdownData = async () => {
            try {
                const [topicsRes, scalesRes] = await Promise.all([
                    filterRangeTopicsService({ searchString: null }, { page: 0, size: 100 }),
                    filterScoreScalesService({ searchString: null }, { page: 0, size: 100 }),
                ]);
                setRangeTopics(topicsRes.data.content);
                setScoreScales(scalesRes.data.content);
            } catch (error) {
                console.error('Error fetching dropdown data:', error);
            }
        };
        fetchDropdownData();
    }, []);

    // Handle search
    const handleSearch = (values: { searchString?: string }) => {
        const sortArray =
            sortField && sortOrder
                ? [`${sortField},${sortOrder === 'ascend' ? 'asc' : 'desc'}`]
                : [];
        fetchQuestionBanks(values.searchString || null, 0, pageSize, sortArray);
        setCurrentPage(0);
    };

    // Handle reset filters
    const handleResetFilters = () => {
        form.resetFields();
        setSortField(null);
        setSortOrder(undefined);
        fetchQuestionBanks(null, 0, pageSize, []);
    };

    // Handle table change (pagination, sorting)
    const handleTableChange = (pagination: any, _filters: any, sorter: any) => {
        const { field, order } = sorter;
        const newSortField = field || null;
        const newSortOrder = order as SortOrder;
        setSortField(newSortField);
        setSortOrder(newSortOrder);
        setCurrentPage(pagination.current - 1);
        setPageSize(pagination.pageSize);

        const sortArray =
            newSortField && newSortOrder
                ? [`${newSortField},${newSortOrder === 'ascend' ? 'asc' : 'desc'}`]
                : [];
        const searchValues = form.getFieldsValue();
        fetchQuestionBanks(
            searchValues.searchString || null,
            pagination.current - 1,
            pagination.pageSize,
            sortArray
        );
    };

    // Handle create question bank
    const handleCreate = async () => {
        try {
            const values = await createForm.validateFields();
            setModalLoading(true);

            const requestData: QuestionBankCreateRequest = {
                questionBankTitle: values.questionBankTitle,
                url: values.url || '',
            };

            await createQuestionBankService(requestData);
            setIsCreateModalOpen(false);
            createForm.resetFields();
            // Reset to page 0 to ensure new question bank is visible
            const searchValues = form.getFieldsValue();
            fetchQuestionBanks(searchValues.searchString ?? null, 0, pageSize);
        } catch (error) {
            console.error('Error creating question bank:', error);
        } finally {
            setModalLoading(false);
        }
    };

    // Handle edit question bank
    const handleEdit = async () => {
        if (!selectedQuestionBank) return;
        try {
            const values = await editForm.validateFields();
            setModalLoading(true);

            const requestData: QuestionBankUpdateRequest = {
                id: selectedQuestionBank.id!,
                questionBankTitle: values.questionBankTitle,
                url: values.url || '',
                isActive: values.isActive,
                isDeleted: values.isDeleted,
                questions: editQuestions,
            };

            await updateQuestionBankService(requestData);
            setIsEditModalOpen(false);
            editForm.resetFields();
            setSelectedQuestionBank(null);
            setEditQuestions([]);
            // Preserve current search state
            const searchValues = form.getFieldsValue();
            fetchQuestionBanks(searchValues.searchString ?? null, currentPage, pageSize);
        } catch (error) {
            console.error('Error updating question bank:', error);
        } finally {
            setModalLoading(false);
        }
    };

    // Open edit modal with full details
    const openEditModal = async (questionBank: QuestionBank) => {
        try {
            setModalLoading(true);
            const response = await getQuestionBankByIdService(questionBank.id!);
            const fullQuestionBank = response.data;
            setSelectedQuestionBank(fullQuestionBank);
            setEditQuestions(fullQuestionBank.questions || []);
            editForm.setFieldsValue({
                questionBankTitle: fullQuestionBank.questionBankTitle,
                url: fullQuestionBank.url,
                isActive: fullQuestionBank.isActive,
                isDeleted: fullQuestionBank.isDeleted,
            });
            setIsEditModalOpen(true);
        } catch (error) {
            console.error('Error fetching question bank details:', error);
        } finally {
            setModalLoading(false);
        }
    };

    // Remove question from edit list (calls backend API)
    const removeQuestionFromEdit = (questionId: number) => {
        if (!selectedQuestionBank) return;
        Modal.confirm({
            title: 'Xác nhận xóa',
            content: 'Bạn có chắc muốn xóa câu hỏi này khỏi ngân hàng đề?',
            okText: 'Xóa',
            okType: 'danger',
            cancelText: 'Hủy',
            onOk: async () => {
                try {
                    await removeQuestionFromBankService(selectedQuestionBank.id!, [questionId]);
                    // Refresh questions list from server
                    const response = await getQuestionBankByIdService(selectedQuestionBank.id!);
                    setEditQuestions(response.data.questions || []);
                } catch (error) {
                    console.error('Error removing question:', error);
                }
            },
        });
    };

    // Open detail drawer
    const openDetailDrawer = async (questionBank: QuestionBank) => {
        try {
            setLoading(true);
            const response = await getQuestionBankByIdService(questionBank.id!);
            setSelectedQuestionBank(response.data);
            setIsDetailDrawerOpen(true);
        } catch (error) {
            console.error('Error fetching question bank details:', error);
        } finally {
            setLoading(false);
        }
    };

    // Handle file upload for AI analysis
    const handleUploadFile = async () => {
        if (fileList.length === 0) return null;

        const uploadFile = fileList[0];
        const file = uploadFile.originFileObj || (uploadFile as unknown as File);

        if (!file || file === undefined) {
            console.error('File is undefined');
            return null;
        }

        setUploadLoading(true);
        try {
            const response = await uploadFileToCloudService(file as File);
            setUploadedUrl(response.data);
            return response.data;
        } catch (error) {
            console.error('Error uploading file:', error);
            return null;
        } finally {
            setUploadLoading(false);
        }
    };

    // Handle AI analysis
    const handleAnalyzeFile = async () => {
        let url = uploadedUrl;
        if (!url && fileList.length > 0) {
            url = (await handleUploadFile()) || '';
        }

        if (!url) {
            return;
        }

        setAnalysisLoading(true);
        try {
            const response = await analysisQuestionService(url);
            setAnalyzedQuestions(response.data?.questions || []);
        } catch (error) {
            console.error('Error analyzing file:', error);
        } finally {
            setAnalysisLoading(false);
        }
    };

    // Handle create question bank from AI
    const handleCreateFromAI = async () => {
        try {
            const values = await aiForm.validateFields();
            setModalLoading(true);

            await createQuestionBankFromAIService({
                questionBankTitle: values.questionBankTitle,
                url: uploadedUrl || '',
                questions: analyzedQuestions,
            });

            setIsAIModalOpen(false);
            aiForm.resetFields();
            setFileList([]);
            setUploadedUrl('');
            setAnalyzedQuestions([]);
            // Refresh the list
            const searchValues = form.getFieldsValue();
            fetchQuestionBanks(searchValues.searchString ?? null, 0, pageSize);
        } catch (error) {
            console.error('Error creating question bank from AI:', error);
        } finally {
            setModalLoading(false);
        }
    };

    // Reset AI modal state
    const resetAIModal = () => {
        setIsAIModalOpen(false);
        aiForm.resetFields();
        setFileList([]);
        setUploadedUrl('');
        setAnalyzedQuestions([]);
    };

    // Reset add question form
    const resetAddQuestionForm = () => {
        addQuestionForm.resetFields();
        setAddQuestionAnswers(createDefaultAnswers());
        setAddQuestionCorrectIndex(0);
        setIsAddQuestionExpanded(false);
    };

    // Update add question answer content
    const updateAddQuestionAnswerContent = (index: number, content: string) => {
        const newAnswers = [...addQuestionAnswers];
        newAnswers[index] = { ...newAnswers[index], content };
        setAddQuestionAnswers(newAnswers);
    };

    // Add answer option for add question
    const addAddQuestionOption = () => {
        setAddQuestionAnswers([...addQuestionAnswers, { content: '', correct: false }]);
    };

    // Remove answer option for add question
    const removeAddQuestionOption = (index: number) => {
        if (addQuestionAnswers.length <= MIN_ANSWER_OPTIONS) return;
        const newAnswers = addQuestionAnswers.filter((_, i) => i !== index);
        setAddQuestionAnswers(newAnswers);
        if (addQuestionCorrectIndex >= newAnswers.length) {
            setAddQuestionCorrectIndex(0);
        } else if (addQuestionCorrectIndex > index) {
            setAddQuestionCorrectIndex(addQuestionCorrectIndex - 1);
        }
    };

    // Handle add question to bank
    const handleAddQuestionToBank = async () => {
        if (!selectedQuestionBank) return;
        try {
            const values = await addQuestionForm.validateFields();
            setAddQuestionLoading(true);

            // Update correct answer
            const updatedAnswers = addQuestionAnswers.map((answer, index) => ({
                id: undefined,
                content: answer.content,
                correct: index === addQuestionCorrectIndex,
            }));

            const requestData: QuestionRequest = {
                id: undefined,
                questionContent: values.questionContent,
                category: values.category || '',
                difficulty: values.difficulty || '',
                answers: updatedAnswers,
                explanation: {
                    id: undefined,
                    explanationVietnamese: values.explanationVietnamese || '',
                    explanationEnglish: values.explanationEnglish || '',
                    isActive: true,
                    isDelete: false,
                },
                active: true,
                delete: false,
            };

            await addQuestionToBankService(selectedQuestionBank.id!, requestData);
            
            // Refresh questions list
            const response = await getQuestionBankByIdService(selectedQuestionBank.id!);
            setEditQuestions(response.data.questions || []);
            resetAddQuestionForm();
        } catch (error) {
            console.error('Error adding question to bank:', error);
        } finally {
            setAddQuestionLoading(false);
        }
    };

    // Render add question answer form
    const renderAddQuestionAnswerForm = () => (
        <div style={{ marginBottom: 16 }}>
            <label style={{ fontWeight: 'bold', display: 'block', marginBottom: 8 }}>
                Đáp án (chọn đáp án đúng):
            </label>
            <Radio.Group
                value={addQuestionCorrectIndex}
                onChange={(e) => setAddQuestionCorrectIndex(e.target.value)}
                style={{ width: '100%' }}
            >
                <Space direction="vertical" style={{ width: '100%' }}>
                    {addQuestionAnswers.map((answer, index) => (
                        <div
                            key={index}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 8,
                                marginBottom: 8,
                            }}
                        >
                            <Radio value={index}>
                                <Input
                                    placeholder={`Đáp án ${String.fromCharCode(65 + index)}`}
                                    value={answer.content}
                                    onChange={(e) => updateAddQuestionAnswerContent(index, e.target.value)}
                                    style={{ width: 350 }}
                                />
                            </Radio>
                            {addQuestionAnswers.length > MIN_ANSWER_OPTIONS && (
                                <Button
                                    type="text"
                                    danger
                                    icon={<DeleteOutlined />}
                                    onClick={() => removeAddQuestionOption(index)}
                                />
                            )}
                        </div>
                    ))}
                </Space>
            </Radio.Group>
            <Button type="dashed" onClick={addAddQuestionOption} icon={<PlusOutlined />} block>
                Thêm đáp án
            </Button>
        </div>
    );

    // Table columns
    const columns = [
        {
            title: 'ID',
            dataIndex: 'id',
            key: 'id',
            width: 80,
            sorter: true,
            sortOrder: sortField === 'id' ? sortOrder : undefined,
        },
        {
            title: 'Tiêu đề',
            dataIndex: 'questionBankTitle',
            key: 'questionBankTitle',
            width: 300,
            ellipsis: true,
            sorter: true,
            sortOrder: sortField === 'questionBankTitle' ? sortOrder : undefined,
        },
        {
            title: 'Số câu hỏi',
            dataIndex: 'questions',
            key: 'questionCount',
            width: 120,
            render: (questions: Question[]) => questions?.length || 0,
        },
        {
            title: 'Người tạo',
            dataIndex: 'createdBy',
            key: 'createdBy',
            width: 150,
            render: (createdBy: any) =>
                createdBy ? `${createdBy.firstName || ''} ${createdBy.lastName || ''}`.trim() || 'N/A' : 'N/A',
        },
        {
            title: 'Trạng thái',
            dataIndex: 'isActive',
            key: 'isActive',
            width: 120,
            render: (isActive: boolean, record: QuestionBank) => (
                <Tag color={record.isDeleted ? 'red' : isActive ? 'green' : 'orange'}>
                    {record.isDeleted ? 'Đã xóa' : isActive ? 'Hoạt động' : 'Tạm dừng'}
                </Tag>
            ),
        },
        {
            title: 'Hành động',
            key: 'action',
            width: 150,
            render: (_: unknown, record: QuestionBank) => (
                <Space size="small">
                    <Button
                        type="text"
                        icon={<EyeOutlined />}
                        onClick={() => openDetailDrawer(record)}
                        title="Xem chi tiết"
                    />
                    <Button
                        type="text"
                        icon={<EditOutlined />}
                        onClick={() => openEditModal(record)}
                        title="Chỉnh sửa"
                    />
                    <Button
                        type="text"
                        icon={<SwapOutlined />}
                        onClick={() => {
                            Modal.confirm({
                                title: 'Chuyển sang bài kiểm tra',
                                content: `Bạn có muốn chuyển ngân hàng đề "${record.questionBankTitle}" thành bài kiểm tra?`,
                                okText: 'Chuyển đổi',
                                cancelText: 'Hủy',
                                onOk: async () => {
                                    await convertBankToQuizService(record.id!);
                                },
                            });
                        }}
                        title="Chuyển thành bài kiểm tra"
                    />
                </Space>
            ),
        },
    ];

    return (
        <div className="question-bank-tab">
            {/* Search Form */}
            <Form
                form={form}
                layout="inline"
                onFinish={handleSearch}
                className="search-form"
                style={{ marginBottom: 16 }}
            >
                <Form.Item name="searchString" label="Tìm kiếm">
                    <Input
                        placeholder="Nhập từ khóa..."
                        prefix={<SearchOutlined />}
                        allowClear
                        style={{ width: 250 }}
                    />
                </Form.Item>
                <Form.Item>
                    <Space>
                        <Button type="primary" htmlType="submit">
                            Tìm kiếm
                        </Button>
                        <Button onClick={handleResetFilters}>Xóa bộ lọc</Button>
                        <Button
                            type="primary"
                            icon={<PlusOutlined />}
                            onClick={() => setIsCreateModalOpen(true)}
                        >
                            Thêm mới
                        </Button>
                        <Button
                            type="default"
                            icon={<RobotOutlined />}
                            onClick={() => setIsAIModalOpen(true)}
                        >
                            Tạo từ AI
                        </Button>
                    </Space>
                </Form.Item>
            </Form>

            {/* Table */}
            <Table
                columns={columns}
                dataSource={questionBanks}
                loading={loading}
                rowKey="id"
                pagination={{
                    current: currentPage + 1,
                    pageSize: pageSize,
                    total: totalElements,
                    showSizeChanger: true,
                    pageSizeOptions: ['5', '10', '20', '50'],
                    showTotal: (total, range) =>
                        `${range[0]}-${range[1]} của ${total} ngân hàng đề`,
                }}
                onChange={handleTableChange}
                rowClassName={(record) => (record.isDeleted ? 'deleted-row' : '')}
                scroll={{ x: 800 }}
            />

            {/* Create Modal */}
            <Modal
                title="Thêm ngân hàng đề mới"
                open={isCreateModalOpen}
                onOk={handleCreate}
                onCancel={() => {
                    setIsCreateModalOpen(false);
                    createForm.resetFields();
                }}
                okText="Tạo mới"
                cancelText="Hủy"
                confirmLoading={modalLoading}
                width={600}
            >
                <Form form={createForm} layout="vertical">
                    <Form.Item
                        name="questionBankTitle"
                        label="Tiêu đề ngân hàng đề"
                        rules={[{ required: true, message: 'Vui lòng nhập tiêu đề!' }]}
                    >
                        <Input placeholder="Nhập tiêu đề ngân hàng đề" />
                    </Form.Item>
                    {/* <Form.Item name="url" label="URL file đề (tùy chọn)">
                        <Input placeholder="Nhập URL file đề" />
                    </Form.Item> */}
                </Form>
            </Modal>

            {/* Edit Modal */}
            <Modal
                title="Chỉnh sửa ngân hàng đề"
                open={isEditModalOpen}
                onOk={handleEdit}
                onCancel={() => {
                    setIsEditModalOpen(false);
                    editForm.resetFields();
                    setSelectedQuestionBank(null);
                    setEditQuestions([]);
                    resetAddQuestionForm();
                }}
                okText="Cập nhật"
                cancelText="Hủy"
                confirmLoading={modalLoading}
                width={800}
            >
                <Form form={editForm} layout="vertical">
                    <Form.Item
                        name="questionBankTitle"
                        label="Tiêu đề ngân hàng đề"
                        rules={[{ required: true, message: 'Vui lòng nhập tiêu đề!' }]}
                    >
                        <Input placeholder="Nhập tiêu đề ngân hàng đề" />
                    </Form.Item>
                    <Form.Item name="url" label="URL file đề">
                        <Input placeholder="Nhập URL file đề" />
                    </Form.Item>
                    <Form.Item name="isActive" label="Trạng thái hoạt động" valuePropName="checked">
                        <Switch checkedChildren="Hoạt động" unCheckedChildren="Tạm dừng" />
                    </Form.Item>
                    <Form.Item name="isDeleted" label="Đánh dấu xóa" valuePropName="checked">
                        <Switch checkedChildren="Đã xóa" unCheckedChildren="Chưa xóa" />
                    </Form.Item>

                    {/* Question List */}
                    {editQuestions.length > 0 && (
                        <div style={{ marginTop: 16 }}>
                            <h4>Danh sách câu hỏi ({editQuestions.length}):</h4>
                            <div style={{ maxHeight: 300, overflow: 'auto' }}>
                                <List
                                    dataSource={editQuestions}
                                    renderItem={(question, index) => (
                                        <Card 
                                            size="small" 
                                            style={{ marginBottom: 8 }}
                                            extra={
                                                <Button
                                                    type="text"
                                                    danger
                                                    size="small"
                                                    onClick={() => removeQuestionFromEdit(question.id!)}
                                                >
                                                    Xóa
                                                </Button>
                                            }
                                        >
                                            <strong>Câu {index + 1}:</strong> {question.questionContent}
                                            <div style={{ marginTop: 4, fontSize: 12, color: '#888' }}>
                                                Chủ đề: {question.category || 'N/A'} | Độ khó: {question.difficulty || 'N/A'}
                                            </div>
                                        </Card>
                                    )}
                                />
                            </div>
                        </div>
                    )}

                    {/* Add Question Section */}
                    <Divider />
                    <Collapse
                        activeKey={isAddQuestionExpanded ? ['addQuestion'] : []}
                        onChange={(keys) => setIsAddQuestionExpanded(keys.includes('addQuestion'))}
                        items={[
                            {
                                key: 'addQuestion',
                                label: (
                                    <Space>
                                        <PlusOutlined />
                                        <span style={{ fontWeight: 'bold' }}>Thêm câu hỏi mới</span>
                                    </Space>
                                ),
                                children: (
                                    <Form form={addQuestionForm} layout="vertical">
                                        <Form.Item
                                            name="questionContent"
                                            label="Nội dung câu hỏi"
                                            rules={[{ required: true, message: 'Vui lòng nhập nội dung câu hỏi!' }]}
                                        >
                                            <Input.TextArea rows={3} placeholder="Nhập nội dung câu hỏi" />
                                        </Form.Item>
                                        <Form.Item
                                            name="category"
                                            label="Chủ đề (RangeTopic)"
                                            rules={[{ required: true, message: 'Vui lòng chọn chủ đề!' }]}
                                        >
                                            <Select
                                                placeholder="Chọn chủ đề"
                                                showSearch
                                                optionFilterProp="label"
                                                options={rangeTopics.map((topic) => ({
                                                    value: topic.content,
                                                    label: `${topic.content} - ${topic.vietnamese}`,
                                                }))}
                                            />
                                        </Form.Item>
                                        <Form.Item
                                            name="difficulty"
                                            label="Mức độ (ScoreScale)"
                                            rules={[{ required: true, message: 'Vui lòng chọn mức độ!' }]}
                                        >
                                            <Select
                                                placeholder="Chọn mức độ"
                                                showSearch
                                                optionFilterProp="label"
                                                options={scoreScales.map((scale) => ({
                                                    value: scale.title,
                                                    label: `${scale.title} (${scale.fromScore}-${scale.toScore})`,
                                                }))}
                                            />
                                        </Form.Item>

                                        <Divider />
                                        {renderAddQuestionAnswerForm()}
                                        <Divider />

                                        <Form.Item name="explanationVietnamese" label="Giải thích (Tiếng Việt)">
                                            <Input.TextArea rows={2} placeholder="Nhập giải thích tiếng Việt" />
                                        </Form.Item>
                                        <Form.Item name="explanationEnglish" label="Giải thích (Tiếng Anh)">
                                            <Input.TextArea rows={2} placeholder="Nhập giải thích tiếng Anh" />
                                        </Form.Item>

                                        <Space>
                                            <Button
                                                type="primary"
                                                onClick={handleAddQuestionToBank}
                                                loading={addQuestionLoading}
                                            >
                                                Lưu câu hỏi
                                            </Button>
                                            <Button onClick={resetAddQuestionForm}>
                                                Hủy
                                            </Button>
                                        </Space>
                                    </Form>
                                ),
                            },
                        ]}
                    />
                </Form>
            </Modal>

            {/* AI Create Modal */}
            <Modal
                title="Tạo ngân hàng đề từ AI"
                open={isAIModalOpen}
                onOk={handleCreateFromAI}
                onCancel={resetAIModal}
                okText="Tạo ngân hàng đề"
                cancelText="Hủy"
                confirmLoading={modalLoading}
                width={900}
                okButtonProps={{ disabled: analyzedQuestions.length === 0 }}
            >
                <Form form={aiForm} layout="vertical">
                    <Form.Item
                        name="questionBankTitle"
                        label="Tiêu đề ngân hàng đề"
                        rules={[{ required: true, message: 'Vui lòng nhập tiêu đề!' }]}
                    >
                        <Input placeholder="Nhập tiêu đề ngân hàng đề" />
                    </Form.Item>

                    <Form.Item label="Tải file đề (docx, pdf)">
                        <Space direction="vertical" style={{ width: '100%' }}>
                            <Upload
                                fileList={fileList}
                                beforeUpload={(file) => {
                                    // Create proper UploadFile object with originFileObj
                                    const uploadFile: UploadFile = {
                                        uid: `-${Date.now()}`,
                                        name: file.name,
                                        status: 'done',
                                        originFileObj: file as any,
                                    };
                                    setFileList([uploadFile]);
                                    setUploadedUrl('');
                                    setAnalyzedQuestions([]);
                                    return false;
                                }}
                                onRemove={() => {
                                    setFileList([]);
                                    setUploadedUrl('');
                                    setAnalyzedQuestions([]);
                                }}
                                accept=".docx,.pdf"
                                maxCount={1}
                            >
                                <Button icon={<UploadOutlined />}>Chọn file</Button>
                            </Upload>
                            <Button
                                type="primary"
                                icon={<FileTextOutlined />}
                                onClick={handleAnalyzeFile}
                                loading={uploadLoading || analysisLoading}
                                disabled={fileList.length === 0}
                            >
                                {uploadLoading
                                    ? 'Đang tải lên...'
                                    : analysisLoading
                                        ? 'Đang phân tích...'
                                        : 'Phân tích file'}
                            </Button>
                        </Space>
                    </Form.Item>

                    {(uploadLoading || analysisLoading) && (
                        <div style={{ textAlign: 'center', padding: '20px' }}>
                            <Spin
                                tip={uploadLoading ? 'Đang tải file lên...' : 'Đang phân tích đề...'}
                            />
                        </div>
                    )}

                    {analyzedQuestions.length > 0 && (
                        <div style={{ marginTop: 16 }}>
                            <h4>Kết quả phân tích ({analyzedQuestions.length} câu hỏi) - Bạn có thể chỉnh sửa trước khi lưu:</h4>
                            <div style={{ maxHeight: 500, overflow: 'auto' }}>
                                <List
                                    dataSource={analyzedQuestions}
                                    renderItem={(question, index) => (
                                        <Card
                                            size="small"
                                            style={{ marginBottom: 12 }}
                                            title={
                                                <Space style={{ width: '100%', justifyContent: 'space-between' }}>
                                                    <span>Câu {index + 1}</span>
                                                    <Button
                                                        type="text"
                                                        danger
                                                        icon={<DeleteOutlined />}
                                                        onClick={() => handleDeleteAnalyzedQuestion(index)}
                                                        size="small"
                                                    >
                                                        Xóa
                                                    </Button>
                                                </Space>
                                            }
                                        >
                                            {/* Question Content */}
                                            <div style={{ marginBottom: 12 }}>
                                                <label style={{ fontWeight: 'bold', display: 'block', marginBottom: 4 }}>
                                                    Nội dung câu hỏi:
                                                </label>
                                                <Input.TextArea
                                                    rows={2}
                                                    value={question.questionContent}
                                                    onChange={(e) => handleUpdateAnalyzedQuestionContent(index, e.target.value)}
                                                    placeholder="Nhập nội dung câu hỏi"
                                                />
                                            </div>

                                            {/* Category and Difficulty */}
                                            <div style={{ display: 'flex', gap: 16, marginBottom: 12 }}>
                                                <div style={{ flex: 1 }}>
                                                    <label style={{ fontWeight: 'bold', display: 'block', marginBottom: 4 }}>
                                                        Chủ đề:
                                                    </label>
                                                    <Select
                                                        placeholder="Chọn chủ đề"
                                                        value={question.category || undefined}
                                                        onChange={(value) => handleUpdateAnalyzedCategory(index, value)}
                                                        style={{ width: '100%' }}
                                                        showSearch
                                                        optionFilterProp="label"
                                                        allowClear
                                                        options={rangeTopics.map((topic) => ({
                                                            value: topic.content,
                                                            label: `${topic.content} - ${topic.vietnamese}`,
                                                        }))}
                                                    />
                                                </div>
                                                <div style={{ flex: 1 }}>
                                                    <label style={{ fontWeight: 'bold', display: 'block', marginBottom: 4 }}>
                                                        Độ khó:
                                                    </label>
                                                    <Select
                                                        placeholder="Chọn độ khó"
                                                        value={question.difficulty || undefined}
                                                        onChange={(value) => handleUpdateAnalyzedDifficulty(index, value)}
                                                        style={{ width: '100%' }}
                                                        showSearch
                                                        optionFilterProp="label"
                                                        allowClear
                                                        options={scoreScales.map((scale) => ({
                                                            value: scale.title,
                                                            label: `${scale.title} (${scale.fromScore}-${scale.toScore})`,
                                                        }))}
                                                    />
                                                </div>
                                            </div>

                                            {/* Answers */}
                                            <div style={{ marginBottom: 12 }}>
                                                <label style={{ fontWeight: 'bold', display: 'block', marginBottom: 4 }}>
                                                    Đáp án (chọn đáp án đúng):
                                                </label>
                                                <Radio.Group
                                                    value={question.answers?.findIndex((a) => a.correct)}
                                                    onChange={(e) => handleSetAnalyzedCorrectAnswer(index, e.target.value)}
                                                    style={{ width: '100%' }}
                                                >
                                                    <Space direction="vertical" style={{ width: '100%' }}>
                                                        {question.answers?.map((answer, ansIndex) => (
                                                            <div
                                                                key={ansIndex}
                                                                style={{
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    gap: 8,
                                                                    marginBottom: 4,
                                                                }}
                                                            >
                                                                <Radio value={ansIndex} style={{ marginRight: 0 }} />
                                                                <Input
                                                                    value={answer.content}
                                                                    onChange={(e) =>
                                                                        handleUpdateAnalyzedAnswerContent(index, ansIndex, e.target.value)
                                                                    }
                                                                    placeholder={`Đáp án ${String.fromCharCode(65 + ansIndex)}`}
                                                                    style={{ flex: 1 }}
                                                                    suffix={
                                                                        answer.correct ? (
                                                                            <Tag color="green" style={{ margin: 0 }}>
                                                                                Đúng
                                                                            </Tag>
                                                                        ) : null
                                                                    }
                                                                />
                                                            </div>
                                                        ))}
                                                    </Space>
                                                </Radio.Group>
                                            </div>

                                            {/* Explanation */}
                                            <Collapse
                                                size="small"
                                                items={[
                                                    {
                                                        key: 'explanation',
                                                        label: 'Giải thích (nhấn để mở)',
                                                        children: (
                                                            <Space direction="vertical" style={{ width: '100%' }}>
                                                                <div>
                                                                    <label style={{ fontSize: 12, color: '#666' }}>
                                                                        Tiếng Việt:
                                                                    </label>
                                                                    <Input.TextArea
                                                                        rows={2}
                                                                        value={question.explanation?.explanationVietnamese || ''}
                                                                        onChange={(e) =>
                                                                            handleUpdateAnalyzedExplanation(
                                                                                index,
                                                                                'explanationVietnamese',
                                                                                e.target.value
                                                                            )
                                                                        }
                                                                        placeholder="Nhập giải thích tiếng Việt"
                                                                    />
                                                                </div>
                                                                <div>
                                                                    <label style={{ fontSize: 12, color: '#666' }}>
                                                                        Tiếng Anh:
                                                                    </label>
                                                                    <Input.TextArea
                                                                        rows={2}
                                                                        value={question.explanation?.explanationEnglish || ''}
                                                                        onChange={(e) =>
                                                                            handleUpdateAnalyzedExplanation(
                                                                                index,
                                                                                'explanationEnglish',
                                                                                e.target.value
                                                                            )
                                                                        }
                                                                        placeholder="Nhập giải thích tiếng Anh"
                                                                    />
                                                                </div>
                                                            </Space>
                                                        ),
                                                    },
                                                ]}
                                            />
                                        </Card>
                                    )}
                                />
                            </div>
                        </div>
                    )}
                </Form>
            </Modal>

            {/* Detail Drawer */}
            <Drawer
                title="Chi tiết ngân hàng đề"
                placement="right"
                onClose={() => {
                    setIsDetailDrawerOpen(false);
                    setSelectedQuestionBank(null);
                }}
                open={isDetailDrawerOpen}
                width={700}
            >
                {selectedQuestionBank && (
                    <>
                        <Descriptions bordered column={1} size="small">
                            <Descriptions.Item label="ID">{selectedQuestionBank.id}</Descriptions.Item>
                            <Descriptions.Item label="Tiêu đề">
                                {selectedQuestionBank.questionBankTitle}
                            </Descriptions.Item>
                            <Descriptions.Item label="URL file">
                                {selectedQuestionBank.url || 'Không có'}
                            </Descriptions.Item>
                            <Descriptions.Item label="Số câu hỏi">
                                {selectedQuestionBank.questions?.length || 0}
                            </Descriptions.Item>
                            <Descriptions.Item label="Người tạo">
                                {selectedQuestionBank.createdBy
                                    ? selectedQuestionBank.createdBy.fullName || 'N/A'
                                    : 'N/A'}
                            </Descriptions.Item>
                            <Descriptions.Item label="Trạng thái">
                                <Tag
                                    color={
                                        selectedQuestionBank.isDeleted
                                            ? 'red'
                                            : selectedQuestionBank.isActive
                                                ? 'green'
                                                : 'orange'
                                    }
                                >
                                    {selectedQuestionBank.isDeleted
                                        ? 'Đã xóa'
                                        : selectedQuestionBank.isActive
                                            ? 'Hoạt động'
                                            : 'Tạm dừng'}
                                </Tag>
                            </Descriptions.Item>
                        </Descriptions>

                        {selectedQuestionBank.questions &&
                            selectedQuestionBank.questions.length > 0 && (
                                <div style={{ marginTop: 20 }}>
                                    <h4>Danh sách câu hỏi:</h4>
                                    <List
                                        dataSource={selectedQuestionBank.questions}
                                        renderItem={(question, index) => (
                                            <Card size="small" style={{ marginBottom: 8 }}>
                                                <strong>Câu {index + 1}:</strong>{' '}
                                                {question.questionContent}
                                                <div style={{ marginTop: 8 }}>
                                                    {question.answers?.map((answer, ansIndex) => (
                                                        <div key={ansIndex}>
                                                            <Checkbox
                                                                checked={answer.correct}
                                                                disabled
                                                            >
                                                                {answer.content}
                                                            </Checkbox>
                                                        </div>
                                                    ))}
                                                </div>
                                            </Card>
                                        )}
                                    />
                                </div>
                            )}
                    </>
                )}
            </Drawer>
        </div>
    );
};

export default QuestionBankTab;
