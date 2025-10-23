"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  useListPostsQuery,
  useHidePostMutation,
  useUnhidePostMutation,
  useDeletePostMutation,
  useUpdatePostMutation,
} from "@/src/features/posts/api/postsApi";
import { toast } from "sonner";

type StatusFilter = "all" | "visible" | "hidden" | "deleted";

export default function PostsManagementPage() {
  const router = useRouter();
  const { status } = useSession();
  const [search, setSearch] = useState("");
  const [current, setCurrent] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [editCaption, setEditCaption] = useState("");

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
  }, [status, router]);

  const { data, isLoading } = useListPostsQuery({
    current,
    pageSize,
    search,
    status: statusFilter,
  });

  const [hidePost, { isLoading: hiding }] = useHidePostMutation();
  const [unhidePost, { isLoading: unhiding }] = useUnhidePostMutation();
  const [deletePost, { isLoading: deleting }] = useDeletePostMutation();
  const [updatePost, { isLoading: updating }] = useUpdatePostMutation();

  const loading = isLoading || hiding || unhiding || deleting || updating;
  const items = data?.items || [];
  const pagination = data?.pagination || {
    current,
    pageSize,
    totalItems: 0,
    totalPages: 1,
  };

  const isEditing = useMemo(() => Boolean(editingId), [editingId]);

  const handleHideToggle = async (id: string, isHidden: boolean) => {
    const action = isHidden ? "Hiện" : "Ẩn";
    const t = toast.loading(`${action} bài đăng...`);
    try {
      if (isHidden) await unhidePost(id).unwrap();
      else await hidePost(id).unwrap();
      toast.success(`${action} thành công`, { id: t });
    } catch (error: any) {
      toast.error(error?.data?.message || `${action} thất bại`, { id: t });
    }
  };

  const handleDelete = async (id: string) => {
    const t = toast.loading("Xóa bài đăng...");
    try {
      await deletePost(id).unwrap();
      toast.success("Xóa thành công", { id: t });
    } catch (error: any) {
      toast.error(error?.data?.message || "Xóa thất bại", { id: t });
    }
  };

  const openEdit = (id: string, content: string, caption?: string) => {
    setEditingId(id);
    setEditContent(content);
    setEditCaption(caption || "");
  };

  const submitEdit = async () => {
    if (!editingId) return;
    const t = toast.loading("Cập nhật bài đăng...");
    try {
      await updatePost({ id: editingId, content: editContent, caption: editCaption }).unwrap();
      toast.success("Cập nhật thành công", { id: t });
      setEditingId(null);
      setEditContent("");
      setEditCaption("");
    } catch (error: any) {
      toast.error(error?.data?.message || "Cập nhật thất bại", { id: t });
    }
  };

  if (status === "loading" || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-gray-300 border-t-indigo-600 rounded-full animate-spin" />
          <p className="text-gray-600">Đang tải danh sách bài đăng...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header controls */}
        <div className="bg-white rounded-lg shadow p-6 flex flex-col md:flex-row md:items-center gap-4 justify-between">
          <h1 className="text-2xl font-bold text-gray-900">Quản lý bài đăng</h1>
          <div className="flex gap-3 items-center">
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrent(1);
              }}
              placeholder="Tìm kiếm nội dung/caption"
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 w-72"
            />
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as StatusFilter);
                setCurrent(1);
              }}
              className="px-3 py-2 border border-gray-300 rounded-lg"
            >
              <option value="all">Tất cả</option>
              <option value="visible">Hiển thị</option>
              <option value="hidden">Đang ẩn</option>
              <option value="deleted">Đã xóa</option>
            </select>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(parseInt(e.target.value));
                setCurrent(1);
              }}
              className="px-3 py-2 border border-gray-300 rounded-lg"
            >
              {[10, 20, 50].map((n) => (
                <option key={n} value={n}>
                  {n} / trang
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-20">
                  Tác giả
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Nội dung
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-24">
                  Trạng thái
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider w-72">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {items.map((p) => {
                const id = p._id;
                const isRowEditing = isEditing && editingId === id;
                return (
                  <tr key={id} className="hover:bg-gray-50 align-top">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 w-20 truncate max-w-[6rem]">
                      {p.author}
                    </td>
                    <td className="px-6 py-4">
                      {isRowEditing ? (
                        <div className="space-y-2">
                          <textarea
                            value={editContent}
                            onChange={(e) => setEditContent(e.target.value)}
                            className="w-full border rounded p-2 text-sm"
                            rows={3}
                          />
                          <input
                            value={editCaption}
                            onChange={(e) => setEditCaption(e.target.value)}
                            placeholder="Caption (tuỳ chọn)"
                            className="w-full border rounded p-2 text-sm"
                          />
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <p className="text-sm text-gray-900 whitespace-pre-wrap break-words">
                            {p.content}
                          </p>
                          {p.caption && (
                            <p className="text-xs text-gray-500">{p.caption}</p>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap w-24">
                      <span
                        className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          p.isDeleted
                            ? "bg-red-100 text-red-800"
                            : p.isHidden
                            ? "bg-yellow-100 text-yellow-800"
                            : "bg-green-100 text-green-800"
                        }`}
                      >
                        {p.isDeleted ? "Đã xóa" : p.isHidden ? "Đang ẩn" : "Hiển thị"}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right w-72 space-x-1">
                      {isRowEditing ? (
                        <>
                          <button
                            onClick={submitEdit}
                            disabled={updating}
                            className="h-8 px-2 text-xs rounded font-medium bg-green-600 text-white disabled:opacity-50"
                          >
                            Lưu
                          </button>
                          <button
                            onClick={() => setEditingId(null)}
                            className="h-8 px-2 text-xs rounded font-medium bg-gray-200 text-gray-800"
                          >
                            Hủy
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => openEdit(id, p.content, p.caption)}
                            className="h-8 px-2 text-xs rounded font-medium bg-indigo-600 text-white hover:bg-indigo-700"
                          >
                            Sửa
                          </button>
                          <button
                            onClick={() => handleHideToggle(id, p.isHidden)}
                            disabled={hiding || unhiding}
                            className="h-8 px-2 text-xs rounded font-medium bg-yellow-600 text-white disabled:opacity-50"
                          >
                            {p.isHidden ? "Hiện" : "Ẩn"}
                          </button>
                          <button
                            onClick={() => handleDelete(id)}
                            disabled={deleting}
                            className="h-8 px-2 text-xs rounded font-medium bg-red-600 text-white disabled:opacity-50"
                          >
                            Xóa
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {items.length === 0 && (
            <div className="p-6 text-center text-gray-500">Không có dữ liệu</div>
          )}
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-600">
            Tổng: {pagination.totalItems} • Trang {pagination.current}/{
              pagination.totalPages
            }
          </div>
          <div className="space-x-2">
            <button
              onClick={() => setCurrent((c) => Math.max(c - 1, 1))}
              disabled={pagination.current <= 1}
              className="px-3 py-1 rounded border text-sm disabled:opacity-50"
            >
              Trước
            </button>
            <button
              onClick={() =>
                setCurrent((c) =>
                  Math.min(c + 1, Math.max(pagination.totalPages, 1))
                )
              }
              disabled={pagination.current >= Math.max(pagination.totalPages, 1)}
              className="px-3 py-1 rounded border text-sm disabled:opacity-50"
            >
              Sau
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
