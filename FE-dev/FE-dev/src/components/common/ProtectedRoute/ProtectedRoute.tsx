import { useEffect } from 'react';
import { message } from 'antd';
import { rolePermissions } from '../../../constants/permissions';
import { Navigate, Outlet } from 'react-router-dom';
import useAuthStore from 'store/authStore';
import './ProtectedRoute.css';
import 'antd/dist/reset.css';

interface ProtectedRouteProps {
    allowedTab: string;
}

const ProtectedRoute = ({ allowedTab }: ProtectedRouteProps) => {
    const { user, isAuthenticated } = useAuthStore();
    const userRole = user?.role || ' ';
    const hasPermission = isAuthenticated ? rolePermissions[userRole]?.includes(allowedTab) : false;

    // Dùng useEffect để hiển thị message một lần, tránh bị duplicate do React StrictMode
    useEffect(() => {
        if (!isAuthenticated) {
            message.error('Vui lòng đăng nhập!');
        } else if (!hasPermission) {
            message.error('Bạn không có quyền truy cập trang này!');
        }
    }, [isAuthenticated, hasPermission]);

    if (!isAuthenticated) {
        return <Navigate to="/" replace />;
    }

    if (!hasPermission) {
        return <Navigate to="/" replace />;
    }

    return <Outlet />;
};

export default ProtectedRoute;
