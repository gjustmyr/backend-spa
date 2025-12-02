import { useState, useEffect, useCallback } from "react";
import Swal from "sweetalert2";
import { FaGraduationCap, FaChevronLeft, FaChevronRight, FaSearch, FaEnvelope, FaKey, FaPhone, FaBriefcase, FaLinkedin } from "react-icons/fa";
import { AiOutlineCheck, AiOutlineClose, AiOutlineEye } from "react-icons/ai";

interface Alumni {
	alumni_id: number;
	first_name: string;
	middle_name: string | null;
	last_name: string;
	contact_number: string | null;
	current_position: string | null;
	company_name: string | null;
	linked_in_url: string | null;
	user_id: number;
	createdAt: string;
	user?: {
		user_id: number;
		email: string;
		role: string;
		status: string;
	};
}

interface Pagination {
	total: number;
	page: number;
	limit: number;
	totalPages: number;
}

const API_URL = "http://localhost:3000/api";

const getAuthHeaders = () => {
	const token = localStorage.getItem("authToken");
	return {
		Authorization: `Bearer ${token}`,
		"Content-Type": "application/json",
	};
};

const useDebounce = (value: string, delay: number) => {
	const [debouncedValue, setDebouncedValue] = useState(value);
	useEffect(() => {
		const handler = setTimeout(() => setDebouncedValue(value), delay);
		return () => clearTimeout(handler);
	}, [value, delay]);
	return debouncedValue;
};

const AlumniTab = () => {
	const [loading, setLoading] = useState(false);
	const [alumni, setAlumni] = useState<Alumni[]>([]);
	const [pagination, setPagination] = useState<Pagination | null>(null);
	const [searchTerm, setSearchTerm] = useState("");
	const debouncedSearch = useDebounce(searchTerm, 400);
	const [currentPage, setCurrentPage] = useState(1);
	const [itemsPerPage, setItemsPerPage] = useState(10);
	const [showModal, setShowModal] = useState(false);
	const [selectedAlumni, setSelectedAlumni] = useState<Alumni | null>(null);

	const fetchAlumni = useCallback(async () => {
		try {
			setLoading(true);
			const params = new URLSearchParams({
				page: currentPage.toString(),
				limit: itemsPerPage.toString(),
			});
			if (debouncedSearch) params.append("search", debouncedSearch);

			const response = await fetch(`${API_URL}/super-admin/alumni?${params}`, {
				headers: getAuthHeaders(),
			});
			if (!response.ok) throw new Error("Failed to fetch Alumni");
			const result = await response.json();
			setAlumni(result.data || []);
			setPagination(result.pagination || null);
		} catch (error: any) {
			console.error(error);
			Swal.fire("Error", error.message || "Failed to load Alumni", "error");
		} finally {
			setLoading(false);
		}
	}, [currentPage, itemsPerPage, debouncedSearch]);

	useEffect(() => {
		fetchAlumni();
	}, [fetchAlumni]);

	useEffect(() => {
		setCurrentPage(1);
	}, [debouncedSearch]);

	const handleView = (alumniItem: Alumni) => {
		setSelectedAlumni(alumniItem);
		setShowModal(true);
	};

	const handleToggleStatus = async (alumniItem: Alumni) => {
		const currentStatus = alumniItem.user?.status === "enabled" ? "enabled" : "disabled";
		const action = currentStatus === "enabled" ? "disable" : "enable";
		const result = await Swal.fire({
			title: `${action === "disable" ? "Disable" : "Enable"} Alumni?`,
			html: `<p class="text-gray-600">${action === "disable" ? "Disable" : "Enable"} <strong>${alumniItem.first_name} ${alumniItem.last_name}</strong>?</p>`,
			icon: "warning",
			showCancelButton: true,
			confirmButtonColor: action === "disable" ? "#dc2626" : "#16a34a",
			cancelButtonColor: "#6b7280",
			confirmButtonText: `Yes, ${action}`,
			cancelButtonText: "Cancel",
		});

		if (!result.isConfirmed) return;

		try {
			setLoading(true);
			const response = await fetch(`${API_URL}/super-admin/alumni/${alumniItem.alumni_id}/toggle-status`, {
				method: "PUT",
				headers: getAuthHeaders(),
			});

			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.message || "Failed to toggle status");
			}

			Swal.fire("Success", `Alumni ${action}d successfully!`, "success");
			fetchAlumni();
		} catch (error: any) {
			Swal.fire("Error", error.message || "Failed to toggle status", "error");
		} finally {
			setLoading(false);
		}
	};

	const handleResetPassword = async (alumniItem: Alumni) => {
		const result = await Swal.fire({
			title: "Reset Password?",
			html: `<p class="text-gray-600">Generate a new password for <strong>${alumniItem.first_name} ${alumniItem.last_name}</strong>?</p><p class="text-blue-600 font-semibold mt-2">📧 New credentials will be sent to their email.</p>`,
			icon: "question",
			showCancelButton: true,
			confirmButtonColor: "#3b82f6",
			cancelButtonColor: "#6b7280",
			confirmButtonText: "Yes, reset password",
			cancelButtonText: "Cancel",
		});

		if (!result.isConfirmed) return;

		try {
			setLoading(true);
			const response = await fetch(`${API_URL}/super-admin/alumni/${alumniItem.alumni_id}/reset-password`, {
				method: "POST",
				headers: getAuthHeaders(),
			});

			const data = await response.json();

			if (!response.ok) {
				throw new Error(data.message || "Failed to reset password");
			}

			if (data.emailSent) {
				Swal.fire("Success", "Password reset successfully! New credentials have been sent via email.", "success");
			} else {
				Swal.fire({
					title: "Password Reset",
					html: `<p class="text-yellow-600 mb-2">⚠️ Email could not be sent.</p><p class="text-gray-600 mb-2">Please provide this password to the Alumni:</p><p class="bg-gray-100 p-3 rounded font-mono text-lg select-all">${data.newPassword}</p>`,
					icon: "warning",
				});
			}
		} catch (error: any) {
			Swal.fire("Error", error.message || "Failed to reset password", "error");
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="space-y-6">
			{/* Search */}
			<div className="bg-gray-50 border border-gray-200 rounded-xs p-4">
				<div className="relative flex-1 max-w-md">
					<FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
					<input
						type="text"
						value={searchTerm}
						onChange={(e) => setSearchTerm(e.target.value)}
						placeholder="Search Alumni..."
						className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xs focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular bg-white"
					/>
				</div>
			</div>

			{/* Table */}
			<div className="bg-white border border-gray-200 rounded-xs overflow-hidden shadow-sm">
				<div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
					<h4 className="poppins-semibold text-gray-700">Alumni</h4>
				</div>
				<div className="overflow-x-auto">
					<table className="w-full">
						<thead className="bg-gray-50">
							<tr>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Name</th>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Email</th>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Position</th>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Company</th>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Status</th>
								<th className="px-4 py-3 text-center text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Actions</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-gray-200">
							{loading ? (
								<tr>
									<td colSpan={6} className="p-8 text-center">
										<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500 mx-auto"></div>
									</td>
								</tr>
							) : alumni.length === 0 ? (
								<tr>
									<td colSpan={6} className="p-8 text-center text-gray-500 poppins-regular">No Alumni found</td>
								</tr>
							) : (
								alumni.map((alumniItem) => (
									<tr key={alumniItem.alumni_id} className="hover:bg-gray-50">
										<td className="px-4 py-3 poppins-regular text-gray-800">
											{alumniItem.first_name} {alumniItem.middle_name ? `${alumniItem.middle_name} ` : ""}
											{alumniItem.last_name}
										</td>
										<td className="px-4 py-3 poppins-regular text-gray-600">{alumniItem.user?.email}</td>
										<td className="px-4 py-3 poppins-regular text-gray-600">{alumniItem.current_position || "N/A"}</td>
										<td className="px-4 py-3 poppins-regular text-gray-600">{alumniItem.company_name || "N/A"}</td>
										<td className="px-4 py-3">
											<span
												className={`px-3 py-1 rounded-xs text-xs poppins-medium ${
													alumniItem.user?.status === "enabled"
														? "bg-green-100 text-green-700"
														: "bg-red-100 text-red-700"
												}`}>
												{alumniItem.user?.status === "enabled" ? "Active" : "Disabled"}
											</span>
										</td>
										<td className="px-4 py-3 text-center">
											<div className="flex items-center justify-center gap-1">
												<button
													onClick={() => handleView(alumniItem)}
													className="p-2 text-blue-500 hover:bg-blue-100 rounded-xs cursor-pointer"
													title="View Profile">
													<AiOutlineEye size={18} />
												</button>
												<button
													onClick={() => handleResetPassword(alumniItem)}
													className="p-2 text-purple-500 hover:bg-purple-100 rounded-xs cursor-pointer"
													title="Reset Password">
													<FaKey size={16} />
												</button>
												<button
													onClick={() => handleToggleStatus(alumniItem)}
													className={`p-2 rounded-xs cursor-pointer ${
														alumniItem.user?.status === "enabled"
															? "text-red-500 hover:bg-red-100"
															: "text-green-500 hover:bg-green-100"
													}`}
													title={alumniItem.user?.status === "enabled" ? "Disable" : "Enable"}>
													{alumniItem.user?.status === "enabled" ? <AiOutlineClose size={18} /> : <AiOutlineCheck size={18} />}
												</button>
											</div>
										</td>
									</tr>
								))
							)}
						</tbody>
					</table>
				</div>
			</div>

			{/* Pagination */}
			{pagination && pagination.totalPages > 0 && (
				<div className="bg-gray-50 border border-gray-200 rounded-xs p-4 flex flex-wrap justify-between items-center gap-4">
					<div className="flex items-center gap-4">
						<span className="text-sm poppins-regular text-gray-600">
							Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, pagination.total)} of{" "}
							{pagination.total} entries
						</span>
						<div className="flex items-center gap-2">
							<span className="text-sm poppins-regular text-gray-600">Per page:</span>
							<select
								value={itemsPerPage}
								onChange={(e) => {
									setItemsPerPage(parseInt(e.target.value));
									setCurrentPage(1);
								}}
								className="border border-gray-300 rounded-xs px-2 py-1 text-sm poppins-regular cursor-pointer">
								<option value="5">5</option>
								<option value="10">10</option>
								<option value="25">25</option>
							</select>
						</div>
					</div>
					<div className="flex items-center gap-2">
						<button
							onClick={() => setCurrentPage(1)}
							disabled={currentPage === 1}
							className={`px-3 py-1 rounded-xs text-sm poppins-medium cursor-pointer ${
								currentPage === 1
									? "bg-gray-200 text-gray-400 cursor-not-allowed"
									: "bg-white border border-gray-300 text-gray-700 hover:bg-gray-100"
							}`}>
							First
						</button>
						<button
							onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
							disabled={currentPage === 1}
							className={`p-2 rounded-xs cursor-pointer ${
								currentPage === 1
									? "bg-gray-200 text-gray-400 cursor-not-allowed"
									: "bg-white border border-gray-300 text-gray-700 hover:bg-gray-100"
							}`}>
							<FaChevronLeft size={12} />
						</button>
						<div className="flex items-center gap-1">
							{Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
								let pageNum;
								if (pagination.totalPages <= 5) {
									pageNum = i + 1;
								} else if (currentPage <= 3) {
									pageNum = i + 1;
								} else if (currentPage >= pagination.totalPages - 2) {
									pageNum = pagination.totalPages - 4 + i;
								} else {
									pageNum = currentPage - 2 + i;
								}
								return (
									<button
										key={pageNum}
										onClick={() => setCurrentPage(pageNum)}
										className={`px-3 py-1 rounded-xs text-sm poppins-medium cursor-pointer ${
											currentPage === pageNum
												? "bg-green-500 text-white"
												: "bg-white border border-gray-300 text-gray-700 hover:bg-gray-100"
										}`}>
										{pageNum}
									</button>
								);
							})}
						</div>
						<button
							onClick={() => setCurrentPage((prev) => Math.min(prev + 1, pagination.totalPages))}
							disabled={currentPage === pagination.totalPages}
							className={`p-2 rounded-xs cursor-pointer ${
								currentPage === pagination.totalPages
									? "bg-gray-200 text-gray-400 cursor-not-allowed"
									: "bg-white border border-gray-300 text-gray-700 hover:bg-gray-100"
							}`}>
							<FaChevronRight size={12} />
						</button>
						<button
							onClick={() => setCurrentPage(pagination.totalPages)}
							disabled={currentPage === pagination.totalPages}
							className={`px-3 py-1 rounded-xs text-sm poppins-medium cursor-pointer ${
								currentPage === pagination.totalPages
									? "bg-gray-200 text-gray-400 cursor-not-allowed"
									: "bg-white border border-gray-300 text-gray-700 hover:bg-gray-100"
							}`}>
							Last
						</button>
					</div>
				</div>
			)}

			{/* View Modal */}
			{showModal && selectedAlumni && (
				<div className="fixed inset-0 flex items-center justify-center z-50">
					<div className="bg-white rounded-xs p-6 w-full max-w-lg shadow-xl max-h-[90vh] overflow-y-auto">
						<h3 className="text-xl poppins-semibold text-gray-800 mb-4">Alumni Profile</h3>
						<div className="space-y-4">
							<div className="bg-gray-50 rounded-xs p-4 space-y-3">
								<div className="flex items-center gap-3">
									<div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center">
										<FaGraduationCap className="text-orange-600" size={32} />
									</div>
									<div>
										<h4 className="text-lg poppins-semibold text-gray-800">
											{selectedAlumni.first_name} {selectedAlumni.middle_name ? `${selectedAlumni.middle_name} ` : ""}
											{selectedAlumni.last_name}
										</h4>
										<span
											className={`px-2 py-1 rounded-xs text-xs poppins-medium ${
												selectedAlumni.user?.status === "enabled"
													? "bg-green-100 text-green-700"
													: "bg-red-100 text-red-700"
											}`}>
											{selectedAlumni.user?.status === "enabled" ? "Active" : "Disabled"}
										</span>
									</div>
								</div>
							</div>
							<div className="space-y-3">
								<div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xs">
									<FaEnvelope className="text-gray-400" size={18} />
									<div>
										<p className="text-xs text-gray-500 poppins-medium">Email</p>
										<p className="text-gray-800 poppins-regular">{selectedAlumni.user?.email || "Not set"}</p>
									</div>
								</div>
								{selectedAlumni.contact_number && (
									<div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xs">
										<FaPhone className="text-gray-400" size={18} />
										<div>
											<p className="text-xs text-gray-500 poppins-medium">Contact Number</p>
											<p className="text-gray-800 poppins-regular">{selectedAlumni.contact_number}</p>
										</div>
									</div>
								)}
								{selectedAlumni.current_position && (
									<div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xs">
										<FaBriefcase className="text-gray-400" size={18} />
										<div>
											<p className="text-xs text-gray-500 poppins-medium">Current Position</p>
											<p className="text-gray-800 poppins-regular">{selectedAlumni.current_position}</p>
										</div>
									</div>
								)}
								{selectedAlumni.company_name && (
									<div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xs">
										<FaBriefcase className="text-gray-400" size={18} />
										<div>
											<p className="text-xs text-gray-500 poppins-medium">Company</p>
											<p className="text-gray-800 poppins-regular">{selectedAlumni.company_name}</p>
										</div>
									</div>
								)}
								{selectedAlumni.linked_in_url && (
									<div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xs">
										<FaLinkedin className="text-gray-400" size={18} />
										<div>
											<p className="text-xs text-gray-500 poppins-medium">LinkedIn</p>
											<a
												href={selectedAlumni.linked_in_url}
												target="_blank"
												rel="noopener noreferrer"
												className="text-blue-600 hover:underline poppins-regular">
												{selectedAlumni.linked_in_url}
											</a>
										</div>
									</div>
								)}
							</div>
							<div className="flex justify-end gap-3 pt-2">
								<button
									type="button"
									onClick={() => setShowModal(false)}
									className="px-4 py-2 border border-gray-300 rounded-xs text-gray-600 hover:bg-gray-100 poppins-medium cursor-pointer">
									Close
								</button>
								<button
									type="button"
									onClick={() => {
										setShowModal(false);
										handleResetPassword(selectedAlumni);
									}}
									className="px-4 py-2 bg-purple-500 text-white rounded-xs hover:bg-purple-600 poppins-medium cursor-pointer flex items-center gap-2">
									<FaKey size={14} /> Reset Password
								</button>
							</div>
						</div>
					</div>
				</div>
			)}
		</div>
	);
};

export default AlumniTab;

