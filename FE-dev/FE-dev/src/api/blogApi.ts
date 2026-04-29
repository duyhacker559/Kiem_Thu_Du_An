import api from '../lib/axios';
import type {
    PostData,
    PostResponse,
    UploadResponse,
    AllPostsRequest,
    AllPostsResponse,
    UpdateStatusRequest,
    UpdateStatusResponse,
    CategoryResponse,
    UpdatePostInfoRequest,
} from '../types/blog';

export const createPost = async (data: PostData): Promise<PostResponse> => {
    const response = await api.post('/api/v1/post/create', data);
    return response.data;
};

export const uploadImage = async (formData: FormData): Promise<UploadResponse> => {
    const response = await api.post('/api/v1/cloud/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
};

export const getAllPosts = async (data: AllPostsRequest): Promise<AllPostsResponse> => {
    const response = await api.post('/api/v1/post/all-posts', data, {
        params: {
            page: data.page || 0,
            size: data.size || 10,
            sort: data.sort || undefined,
        },
    });
    return response.data;
};

// API lấy bài viết của chính consultant - dành cho CONSULTANT role
export const getOwnPosts = async (data: AllPostsRequest): Promise<AllPostsResponse> => {
    const response = await api.post('/api/v1/post/own-posts', data, {
        params: {
            page: data.page || 0,
            size: data.size || 10,
            sort: data.sort || undefined,
        },
    });
    return response.data;
};

export const updatePostStatus = async (
    data: UpdateStatusRequest
): Promise<UpdateStatusResponse> => {
    const response = await api.post('/api/v1/post/update-status', data);
    return response.data;
};

export const getCategories = async (): Promise<CategoryResponse> => {
    const response = await api.get('/api/v1/category/post');
    return response.data;
};

// API mới cho trang Blog public - không yêu cầu token
export const getPublicPosts = async (data: AllPostsRequest): Promise<AllPostsResponse> => {
    const response = await api.post(
        '/api/v1/post/get-posts',
        {
            searchString: data.title || null,
            title: data.title || null,
            categoryPost: data.categoryPost || [],
            categories: data.categoryPost || [],
            fromDate: data.fromDate || null,
            toDate: data.toDate || null,
            isActive: null,
            isDelete: null,
        },
        {
            params: {
                page: data.page || 0,
                size: data.size || 10,
                sort: data.sort || 'createdAt,desc',
            },
        }
    );
    return response.data;
};

// API chỉnh sửa thông tin bài viết
export const updatePostInfo = async (data: UpdatePostInfoRequest): Promise<PostResponse> => {
    const response = await api.post('/api/v1/post/update-info', data);
    return response.data;
};
