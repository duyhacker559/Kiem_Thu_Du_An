import React, { useEffect, useState } from 'react';
import { Button, Card, Col, Row, Typography, Spin } from 'antd';
import { useNavigate } from 'react-router-dom';
import {
    FacebookFilled,
    YoutubeFilled,
    MailOutlined,
    PhoneOutlined,
    CheckCircleFilled,
    TeamOutlined,
} from '@ant-design/icons';
import './Home.css';
import { getCourseRoleStudent } from '../../../api/courseApi';
import type { Course } from '../../../types/course';

const { Title, Paragraph, Text, Link } = Typography;

const testimonials = [
    {
        name: 'Nguyễn Minh Anh',
        role: 'Sinh viên ĐH Bách Khoa',
        feedback:
            'Sau 2 tháng học ở đây, mình tăng từ 550 lên 735 TOEIC. Hệ thống học rất khoa học và dễ theo dõi tiến độ!',
        avatar: 'https://randomuser.me/api/portraits/women/32.jpg',
    },
    {
        name: 'Trần Đức Huy',
        role: 'Nhân viên văn phòng',
        feedback: 'Khóa học rõ ràng, dễ hiểu. Đặc biệt phần luyện nghe giúp mình tự tin hơn rất nhiều khi thi thật.',
        avatar: 'https://randomuser.me/api/portraits/men/44.jpg',
    },
    {
        name: 'Lê Thị Hương',
        role: 'Giáo viên Tiếng Anh',
        feedback: 'Platform này có nội dung cập nhật theo đề thi mới nhất. Tôi thường giới thiệu cho học sinh của mình.',
        avatar: 'https://randomuser.me/api/portraits/women/68.jpg',
    },
    {
        name: 'Phạm Quang Vinh',
        role: 'Kỹ sư IT',
        feedback: 'Từ 400 điểm lên 650 trong 3 tháng! Phần thống kê giúp mình biết đâu là điểm yếu cần cải thiện.',
        avatar: 'https://randomuser.me/api/portraits/men/22.jpg',
    },
];

const Home: React.FC = () => {
    const navigate = useNavigate();
    const [featuredCourses, setFeaturedCourses] = useState<Course[]>([]);
    const [loadingCourses, setLoadingCourses] = useState(true);

    // Fetch 3 featured courses from API
    useEffect(() => {
        const fetchFeaturedCourses = async () => {
            try {
                const response = await getCourseRoleStudent({
                    fromDate: null,
                    toDate: null,
                    title: null,
                    categories: [],
                    page: 0,
                    size: 3, // Only fetch 3 courses
                    sort: 'createdAt,desc', // Latest courses first
                });
                if (response.code === 200) {
                    setFeaturedCourses(response.data.content);
                }
            } catch (error) {
                console.error('Failed to fetch featured courses:', error);
            } finally {
                setLoadingCourses(false);
            }
        };
        fetchFeaturedCourses();
    }, []);

    // Helper to get author name
    const getAuthorName = (course: Course) => {
        if (course.authorName) return course.authorName;
        if (course.author) return `${course.author.firstName} ${course.author.lastName}`;
        return 'Chưa xác định';
    };

    return (
        <div className="Home">
            {/* Hero Banner */}
            <div
                className="home-banner"
                style={{
                    backgroundImage:
                        "url('https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=1600&h=900&fit=crop')",
                }}
            >
                <div className="home-banner-content">
                    <Title>Chinh phục TOEIC một cách dễ dàng</Title>
                    <Paragraph>
                        Lộ trình học toàn diện – luyện đề chuẩn format – chấm điểm tự động – phân tích
                        điểm mạnh/yếu chi tiết.
                    </Paragraph>
                    <Button type="primary" size="large" onClick={() => navigate('/courses')}>
                        Bắt đầu học ngay
                    </Button>
                </div>
                <div className="home-banner-overlay"></div>
            </div>

            {/* Features Section
            <Row gutter={[24, 24]} justify="center" className="home-features">
                {features.map((item, index) => (
                    <Col xs={24} sm={12} md={6} key={index}>
                        <Card bordered={false} hoverable>
                            <div className={`feature-icon ${item.iconClass}`}>
                                {item.icon}
                            </div>
                            <Title level={4}>{item.title}</Title>
                            <Paragraph>{item.description}</Paragraph>
                        </Card>
                    </Col>
                ))}
            </Row> */}

            {/* About Section */}
            <div className="home-about">
                <Row gutter={[48, 32]} align="middle" justify="center">
                    <Col xs={24} md={10} style={{ textAlign: 'center' }}>
                        <img
                            src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=500&h=400&fit=crop"
                            alt="About LearnEZ"
                        />
                    </Col>

                    <Col xs={24} md={14}>
                        <Title level={3}>Về LearnEZ</Title>
                        <Paragraph>
                            Chúng tôi là một nhóm gồm các giảng viên, lập trình viên và chuyên gia
                            giáo dục, luôn nỗ lực tạo ra nền tảng học TOEIC chất lượng cao nhất.
                        </Paragraph>
                        <Paragraph>
                            Với đội ngũ nhiều kinh nghiệm và nội dung được cập nhật liên tục theo
                            định dạng đề thi mới nhất, chúng tôi cam kết mang đến trải nghiệm học
                            tập hiệu quả, khoa học và cá nhân hóa.
                        </Paragraph>

                        <div style={{ marginTop: 24 }}>
                            <div className="about-feature">
                                <CheckCircleFilled style={{ fontSize: 24, color: '#52c41a' }} />
                                <Text strong>Bài giảng và bài tập chất lượng cao</Text>
                            </div>
                            <div className="about-feature">
                                <TeamOutlined style={{ fontSize: 24, color: '#1890ff' }} />
                                <Text strong>Đội ngũ hỗ trợ nhiệt tình 24/7</Text>
                            </div>
                        </div>
                    </Col>
                </Row>
            </div>

            {/* Hot Courses Section */}
            <div className="home-hot-course">
                <div className="section-header">
                    <Title level={2}>Các khóa học nổi bật</Title>
                    <Button type="link" onClick={() => navigate('/courses')} style={{ fontSize: 16 }}>
                        Xem tất cả →
                    </Button>
                </div>

                {loadingCourses ? (
                    <div style={{ textAlign: 'center', padding: '40px 0' }}>
                        <Spin size="large" />
                    </div>
                ) : (
                    <Row gutter={[24, 24]}>
                        {featuredCourses.map((course) => (
                            <Col key={course.id} xs={24} sm={12} md={8} lg={8}>
                                <Card
                                    hoverable
                                    onClick={() => navigate('/courses')}
                                    cover={
                                        <img
                                            className="img_kh_hot"
                                            alt={course.title}
                                            src={course.thumbnailUrl || 'https://placehold.co/400x250/e8e8e8/666?text=Course'}
                                            onError={(e) => {
                                                (e.target as HTMLImageElement).src = 'https://placehold.co/400x250/e8e8e8/666?text=Course';
                                            }}
                                        />
                                    }
                                >
                                    <span className="course-category">{course.categoryName || 'TOEIC'}</span>
                                    <h3 className="course-title">{course.title}</h3>
                                    <p className="course-meta">
                                        <strong>Tác giả:</strong> {getAuthorName(course)}
                                    </p>
                                    <div className="course-actions">
                                        <Button type="primary">Xem chi tiết</Button>
                                    </div>
                                </Card>
                            </Col>
                        ))}
                    </Row>
                )}
            </div>

            {/* Testimonials Section */}
            <div className="home-testimonials">
                <Title level={2}>Học viên nói gì về LearnEZ?</Title>
                <Row gutter={[24, 24]}>
                    {testimonials.map((item, index) => (
                        <Col xs={24} sm={12} md={6} key={index}>
                            <div className="testimonial-card">
                                <img
                                    src={item.avatar}
                                    alt={item.name}
                                    className="testimonial-avatar"
                                />
                                <div className="testimonial-name">{item.name}</div>
                                <div className="testimonial-role">{item.role}</div>
                                <div className="testimonial-quote">{item.feedback}</div>
                            </div>
                        </Col>
                    ))}
                </Row>
            </div>

            {/* CTA Section */}
            <div className="home-cta">
                <Title level={3}>Sẵn sàng nâng điểm TOEIC của bạn chưa?</Title>
                <p className="cta-subtitle">Tham gia cùng hàng nghìn học viên đã đạt được mục tiêu của mình</p>
                <Button type="primary" size="large" onClick={() => navigate('/register')}>
                    Đăng ký miễn phí ngay!
                </Button>
            </div>

            {/* Footer */}
            <div className="home-footer">
                <Row gutter={[32, 24]} justify="space-between">
                    <Col xs={24} sm={12} md={10}>
                        <Title level={4}>LearnEZ</Title>
                        <Paragraph>
                            Nền tảng luyện thi TOEIC trực tuyến hàng đầu – cập nhật theo định dạng
                            đề thi mới nhất của ETS.
                        </Paragraph>
                    </Col>
                    <Col xs={24} sm={12} md={8}>
                        <Title level={5}>Liên hệ</Title>
                        <div className="footer-contact">
                            <MailOutlined /> support@learnez.vn
                        </div>
                        <div className="footer-contact">
                            <PhoneOutlined /> 0123 456 789
                        </div>
                    </Col>
                    <Col xs={24} sm={24} md={6}>
                        <Title level={5}>Kết nối với chúng tôi</Title>
                        <div className="footer-social">
                            <Link href="https://facebook.com" target="_blank">
                                <FacebookFilled />
                            </Link>
                            <Link href="https://youtube.com" target="_blank">
                                <YoutubeFilled />
                            </Link>
                        </div>
                    </Col>
                </Row>
                <div className="footer-bottom">
                    <Text>
                        © {new Date().getFullYear()} LearnEZ. Được phát triển bởi Nhóm Phát Triển
                        EdTech.
                    </Text>
                </div>
            </div>
        </div>
    );
};

export default Home;
