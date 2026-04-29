import { useEffect, useState } from 'react';
import { Form, Input, DatePicker, Select, Button, message, Upload, Spin } from 'antd';
import { CameraOutlined, LoadingOutlined } from '@ant-design/icons';
import { updatePasswordService } from '../../../../../services/authService';
import './ProfileCard.css';
import type { UpdatePasswordRequest } from 'types/auth';
import moment from 'moment';
import { getUserProfileService, updateUserInfoService } from '../../../../../services/userService';
import { uploadImageService } from '../../../../../services/blogService';
import type { UpdateUserInfoRequest } from 'types/user';
import useAuthStore from '../../../../../store/authStore';

const { Option } = Select;

const DEFAULT_AVATAR = 'https://cdn-icons-png.flaticon.com/256/4202/4202849.png';

const ProfileCard = () => {
    const [form] = Form.useForm();
    const [isEditing, setIsEditing] = useState(false);
    const [mode, setMode] = useState<'profile' | 'changePassword'>('profile');
    const [loading, setLoading] = useState(false);
    const [avatarUrl, setAvatarUrl] = useState<string>(DEFAULT_AVATAR);
    const [uploadingAvatar, setUploadingAvatar] = useState(false);
    const [pendingAvatarUrl, setPendingAvatarUrl] = useState<string | null>(null);

    const updateUser = useAuthStore((state) => state.updateUser);

    useEffect(() => {
        const fetchUserProfile = async () => {
            try {
                const response = await getUserProfileService();
                const data = response.data;
                form.setFieldsValue({
                    firstName: data.firstName || '',
                    lastName: data.lastName || '',
                    phone: data.phone || '',
                    address: data.address || '',
                    dob: data.dob ? moment(data.dob) : null,
                    gender: data.gender,
                    customerId:
                        'CUS' + Math.floor(100000000 + Math.random() * 900000000).toString(),
                });
                // Set avatar from API response
                if (data.avatarUrl) {
                    setAvatarUrl(data.avatarUrl);
                    // Also update auth store with avatar
                    updateUser({
                        firstName: data.firstName,
                        lastName: data.lastName,
                        avatarUrl: data.avatarUrl,
                    });
                }
            } catch (error) {
                console.error('Failed to fetch user profile:', error);
            }
        };
        fetchUserProfile();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [form]);

    const handleEdit = () => {
        setIsEditing(true);
        setMode('profile');
        setPendingAvatarUrl(null);
    };

    const handleAvatarUpload = async (file: File) => {
        // Validate file type
        const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
        if (!allowedTypes.includes(file.type)) {
            message.error('Chỉ hỗ trợ định dạng: JPG, PNG, GIF, WEBP');
            return false;
        }

        // Validate file size (max 5MB)
        if (file.size > 5 * 1024 * 1024) {
            message.error('Kích thước ảnh tối đa là 5MB');
            return false;
        }

        setUploadingAvatar(true);
        try {
            const formData = new FormData();
            formData.append('file', file);

            const response = await uploadImageService(formData);
            if (response.code === 200 || response.code === 201) {
                const uploadedUrl = response.data;
                setPendingAvatarUrl(uploadedUrl);
                setAvatarUrl(uploadedUrl);
                message.success('Tải ảnh lên thành công! Nhấn "Lưu" để cập nhật.');
            } else {
                message.error('Upload ảnh thất bại');
            }
        } catch (error) {
            console.error('Upload avatar error:', error);
            message.error('Lỗi khi tải ảnh lên');
        } finally {
            setUploadingAvatar(false);
        }

        return false; // Prevent default upload behavior
    };

    const handleSave = async (values: Record<string, any>) => {
        setLoading(true);
        console.log('Saved values:', values);
        try {
            if (mode === 'changePassword') {
                const passWordData: UpdatePasswordRequest = {
                    oldPassword: values.oldPassword,
                    password: values.newPassword,
                };
                const response = await updatePasswordService(passWordData);
                if (response.code === 200) {
                    form.resetFields(['oldPassword', 'newPassword', 'confirmPassword']);
                    message.success('Đổi mật khẩu thành công');
                }
            } else {
                const updateUserData: UpdateUserInfoRequest = {
                    firstName: values.firstName,
                    lastName: values.lastName,
                    dob: values.dob,
                    gender: values.gender === 'MALE' ? 1 : values.gender === 'FEMALE' ? 2 : 3,
                    phone: values.phone,
                    address: values.address,
                    // Include avatar URL if changed
                    ...(pendingAvatarUrl && { avatarUrl: pendingAvatarUrl }),
                };
                const response = await updateUserInfoService(updateUserData);
                const data = response.data;
                form.setFieldsValue({
                    firstName: data.firstName || '',
                    lastName: data.lastName || '',
                    phone: data.phone || '',
                    address: data.address || '',
                    dob: data.dob ? moment(data.dob) : null,
                    gender: data.gender,
                });

                // Update auth store with new user info (for sidebar sync)
                updateUser({
                    firstName: data.firstName,
                    lastName: data.lastName,
                    avatarUrl: data.avatarUrl || avatarUrl,
                });

                // Reset pending avatar
                setPendingAvatarUrl(null);
            }
        } catch (error) {
            console.error('Lỗi khi lưu:', error);
        } finally {
            setLoading(false);
            setIsEditing(false);
            setMode('profile');
        }
    };

    const handleChangePassword = () => {
        setIsEditing(true);
        setMode('changePassword');
    };

    const handleCancel = () => {
        setIsEditing(false);
        setMode('profile');
        // Reset avatar if there was a pending change
        if (pendingAvatarUrl) {
            // Fetch original avatar from API
            getUserProfileService().then((response) => {
                if (response.data.avatarUrl) {
                    setAvatarUrl(response.data.avatarUrl);
                } else {
                    setAvatarUrl(DEFAULT_AVATAR);
                }
            });
            setPendingAvatarUrl(null);
        }
        if (mode === 'changePassword') {
            form.resetFields(['oldPassword', 'newPassword', 'confirmPassword']);
        }
    };

    return (
        <div className="profile-details">
            <div className="student-card">
                <div className="card-left">
                    <div className="avatar-container">
                        <img
                            src={avatarUrl || DEFAULT_AVATAR}
                            alt="Avatar"
                            className="avatar-img"
                            onError={(e) => {
                                (e.target as HTMLImageElement).src = DEFAULT_AVATAR;
                            }}
                        />
                        {isEditing && mode === 'profile' && (
                            <Upload
                                accept="image/jpeg,image/png,image/gif,image/webp"
                                showUploadList={false}
                                beforeUpload={handleAvatarUpload}
                                disabled={uploadingAvatar}
                            >
                                <div className="avatar-overlay">
                                    {uploadingAvatar ? (
                                        <Spin
                                            indicator={
                                                <LoadingOutlined
                                                    style={{ fontSize: 24, color: '#fff' }}
                                                />
                                            }
                                        />
                                    ) : (
                                        <>
                                            <CameraOutlined
                                                style={{ fontSize: 24, color: '#fff' }}
                                            />
                                            <span style={{ color: '#fff', fontSize: 12 }}>
                                                Đổi ảnh
                                            </span>
                                        </>
                                    )}
                                </div>
                            </Upload>
                        )}
                    </div>
                </div>
                <div className="card-right">
                    <Form form={form} layout="vertical" onFinish={handleSave}>
                        {mode === 'profile' && (
                            <>
                                <div className="info-row">
                                    <Form.Item label="Họ" name="firstName">
                                        <Input disabled={!isEditing} />
                                    </Form.Item>
                                    <Form.Item label="Tên" name="lastName">
                                        <Input disabled={!isEditing} />
                                    </Form.Item>
                                </div>
                                <div className="info-row">
                                    <Form.Item label="Ngày sinh" name="dob">
                                        <DatePicker
                                            style={{ width: '100%' }}
                                            disabled={!isEditing}
                                        />
                                    </Form.Item>
                                    <Form.Item label="Giới tính" name="gender">
                                        <Select disabled={!isEditing}>
                                            <Option value={'MALE'}>Nam</Option>
                                            <Option value={'FEMALE'}>Nữ</Option>
                                            <Option value={'OTHER'}>Khác</Option>
                                        </Select>
                                    </Form.Item>
                                </div>
                                <Form.Item label="Số điện thoại" name="phone">
                                    <Input disabled={!isEditing} />
                                </Form.Item>
                                <Form.Item label="Địa chỉ" name="address">
                                    <Input disabled={!isEditing} />
                                </Form.Item>
                                <Form.Item label="Mã khách hàng" name="customerId">
                                    <Input disabled />
                                </Form.Item>
                            </>
                        )}
                        {mode === 'changePassword' && (
                            <>
                                <Form.Item
                                    name="oldPassword"
                                    label="Mật khẩu cũ"
                                    rules={[
                                        { required: true, message: 'Vui lòng nhập mật khẩu cũ!' },
                                    ]}
                                >
                                    <Input.Password />
                                </Form.Item>
                                <Form.Item
                                    name="newPassword"
                                    label="Mật khẩu mới"
                                    rules={[
                                        { required: true, message: 'Vui lòng nhập mật khẩu mới!' },
                                        { min: 6, message: 'Mật khẩu phải dài ít nhất 6 ký tự!' },
                                    ]}
                                >
                                    <Input.Password />
                                </Form.Item>
                                <Form.Item
                                    name="confirmPassword"
                                    label="Xác nhận mật khẩu"
                                    rules={[
                                        { required: true, message: 'Vui lòng xác nhận mật khẩu!' },
                                        ({ getFieldValue }) => ({
                                            validator(_, value) {
                                                if (
                                                    !value ||
                                                    getFieldValue('newPassword') === value
                                                )
                                                    return Promise.resolve();
                                                return Promise.reject(
                                                    new Error('Mật khẩu không khớp!')
                                                );
                                            },
                                        }),
                                    ]}
                                >
                                    <Input.Password />
                                </Form.Item>
                            </>
                        )}
                    </Form>
                </div>
            </div>
            <div className="button-group">
                {!isEditing && (
                    <div>
                        <Button type="primary" onClick={handleEdit}>
                            Sửa thông tin
                        </Button>
                        <Button
                            type="default"
                            onClick={handleChangePassword}
                            style={{ marginLeft: 10 }}
                        >
                            Đổi mật khẩu
                        </Button>
                    </div>
                )}
                {isEditing && (
                    <div>
                        <Button
                            type="primary"
                            htmlType="submit"
                            onClick={() => form.submit()}
                            style={{ marginLeft: 10 }}
                            loading={loading}
                        >
                            Lưu
                        </Button>
                        <Button type="default" onClick={handleCancel} style={{ marginLeft: 10 }}>
                            Thoát
                        </Button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ProfileCard;

