// src/components/manage/ClassManagement/ClassFilter/ClassFilter.tsx
import { Form, Input, Select, DatePicker, Button, Row, Col } from 'antd';
import type { User } from '../../../types/user';
import { PlusOutlined, HomeOutlined } from '@ant-design/icons';
import useAuthStore from '../../../store/authStore';

const { RangePicker } = DatePicker;
const { Option } = Select;

interface ClassFilterProps {
    onFilter: (values: any) => void;
    createClassService: (data: any) => void;
    onManageRooms: () => void;
    teachers: User[];
    loading: boolean;
}

const ClassFilter = ({ onFilter, teachers, loading, createClassService, onManageRooms }: ClassFilterProps) => {
    const [form] = Form.useForm();
    const { user } = useAuthStore();
    const isTeacher = user?.role === 'teacher';

    const handleFinish = (values: any) => {
        const filters = {
            ...values,
            fromDate: values.dateRange?.[0]?.format('YYYY-MM-DD'),
            toDate: values.dateRange?.[1]?.format('YYYY-MM-DD'),
            dateRange: undefined,
        };
        onFilter(filters);
    };

    const handleReset = () => {
        form.resetFields();
        onFilter({});
    };

    return (
        <Form form={form} layout="inline" onFinish={handleFinish} className="class-filter-form">
            <Row gutter={16} style={{ width: '100%' }}>
                {/* Khi là TEACHER: span=12, khi không là TEACHER: span=8 */}
                <Col span={isTeacher ? 10 : 8}>
                    <Form.Item name="searchString" label="Tìm kiếm">
                        <Input placeholder="Nhập tên, tiêu đề lớp học..." allowClear />
                    </Form.Item>
                </Col>
                {/* Ẩn filter giáo viên nếu role là TEACHER */}
                {!isTeacher && (
                    <Col span={8}>
                        <Form.Item name="idTeacher" label="Giáo viên">
                            <Select placeholder="Chọn giáo viên" allowClear>
                                {teachers.map((teacher) => (
                                    <Option key={teacher.id} value={teacher.id}>
                                        {`${teacher.firstName} ${teacher.lastName}`}
                                    </Option>
                                ))}
                            </Select>
                        </Form.Item>
                    </Col>
                )}
                {/* Khi là TEACHER: span=12, khi không là TEACHER: span=8 */}
                <Col span={8}>
                    <Form.Item name="dateRange" label="Ngày tạo">
                        <RangePicker style={{ width: '100%' }} />
                    </Form.Item>
                </Col>
                <Col
                    span={24}
                    style={{
                        textAlign: 'right',
                        marginTop: 16,
                    }}
                >
                    {/* Ẩn nút thêm lớp học nếu role là TEACHER */}
                    {!isTeacher && (
                        <Button
                            type="primary"
                            icon={<PlusOutlined />}
                            onClick={createClassService}
                            style={{ marginRight: 8 }}
                        >
                            Thêm lớp học mới
                        </Button>
                    )}
                    {!isTeacher && (
                        <Button
                            icon={<HomeOutlined />}
                            onClick={onManageRooms}
                            style={{ marginRight: 8 }}
                        >
                            Quản lý phòng học
                        </Button>
                    )}
                    <Button
                        type="primary"
                        htmlType="submit"
                        loading={loading}
                        style={{ marginRight: 8 }}
                    >
                        Tìm kiếm
                    </Button>
                    <Button onClick={handleReset} disabled={loading}>
                        Xóa bộ lọc
                    </Button>
                </Col>
            </Row>
        </Form>
    );
};

export default ClassFilter;

