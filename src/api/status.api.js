import api from "./axios";

export const getStatusFeed = () => api.get("/status");

export const postTextStatus = (data) => api.post("/status", data);

export const postImageStatus = ({ file, caption }, onProgress) => {
    const form = new FormData();
    if (caption) form.append("caption", caption);
    form.append("file", file, file.name || "status.jpg");
    return api.post("/status/image", form, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (e) => e.total && onProgress?.(Math.round((e.loaded / e.total) * 100)),
    });
};

export const markStatusViewed = (id) => api.put(`/status/${id}/view`);

export const getStatusViewers = (id) => api.get(`/status/${id}/viewers`);

export const deleteStatus = (id) => api.delete(`/status/${id}`);
