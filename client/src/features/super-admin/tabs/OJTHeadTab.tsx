import { useState, useEffect, useCallback } from "react";
import Swal from "sweetalert2";
import { FaUserTie, FaChevronLeft, FaChevronRight, FaSearch, FaPhone, FaEnvelope, FaMapMarkerAlt, FaClock, FaKey } from "react-icons/fa";
import { AiOutlinePlus, AiOutlineCheck, AiOutlineClose, AiOutlineEye, AiOutlineEdit } from "react-icons/ai";

interface OJTHead {
	ojt_head_id: number;
	first_name: string;
	middle_name: string | null;
	last_name: string;
	contact_number: string | null;
	office_location: string | null;
	office_hours: string | null;
	user_id: number;
	status: string;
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

// Debounce hook
const useDebounce = (value: string, delay: number) => {
	const [debouncedValue, setDebouncedValue] = useState(value);
	useEffect(() => {
		const handler = setTimeout(() => setDebouncedValue(value), delay);
		return () => clearTimeout(handler);
	}, [value, delay]);
	return debouncedValue;
};

const OJTHeadTab = () => {
	const [loading, setLoading] = useState(false);
	const [currentOJTHead, setCurrentOJTHead] = useState<OJTHead | null>(null);
	const [allOJTHeads, setAllOJTHeads] = useState<OJTHead[]>([]);
	const [pagination, setPagination] = useState<Pagination | null>(null);

	// Search and pagination
	const [searchTerm, setSearchTerm] = useState("");
	const debouncedSearch = useDebounce(searchTerm, 400);
	const [currentPage, setCurrentPage] = useState(1);
	const [itemsPerPage, setItemsPerPage] = useState(10);

	// Modal state
	const [showModal, setShowModal] = useState(false);
	const [modalMode, setModalMode] = useState<"create" | "view" | "edit">("create");
	const [selectedOJTHead, setSelectedOJTHead] = useState<OJTHead | null>(null);
	const [formData, setFormData] = useState({
		first_name: "",
		middle_name: "",
		last_name: "",
		email: "",
		contact_number: "",
		office_location: "",
		office_hours: "",
	});

	// Fetch current active OJT Head
	const fetchCurrentOJTHead = async () => {
		try {
			const response = await fetch(`${API_URL}/super-admin/ojt-head`, {
				headers: getAuthHeaders(),
			});
			if (!response.ok) throw new Error("Failed to fetch OJT Head");
			const result = await response.json();
			setCurrentOJTHead(result.data || null);
		} catch (error) {
			console.error(error);
		}
	};

	// Fetch all OJT Heads (paginated)
	const fetchAllOJTHeads = useCallback(async () => {
		try {
			setLoading(true);
			const params = new URLSearchParams({
				page: currentPage.toString(),
				limit: itemsPerPage.toString(),
			});
			if (debouncedSearch) params.append("search", debouncedSearch);

			const response = await fetch(`${API_URL}/super-admin/ojt-heads?${params}`, {
				headers: getAuthHeaders(),
			});
			if (!response.ok) throw new Error("Failed to fetch OJT Heads");
			const result = await response.json();
			setAllOJTHeads(result.data || []);
			setPagination(result.pagination || null);
		} catch (error: any) {
			console.error(error);
			Swal.fire("Error", error.message || "Failed to load OJT Heads", "error");
		} finally {
			setLoading(false);
		}
	}, [currentPage, itemsPerPage, debouncedSearch]);

	useEffect(() => {
		fetchCurrentOJTHead();
	}, []);

	useEffect(() => {
		fetchAllOJTHeads();
	}, [fetchAllOJTHeads]);

	useEffect(() => {
		setCurrentPage(1);
	}, [debouncedSearch]);

	// Open create modal
	const handleOpenCreate = () => {
		setModalMode("create");
		setSelectedOJTHead(null);
		setFormData({
			first_name: "",
			middle_name: "",
			last_name: "",
			email: "",
			contact_number: "",
			office_location: "",
			office_hours: "",
		});
		setShowModal(true);
	};

	// Open view modal
	const handleView = (ojtHead: OJTHead) => {
		setModalMode("view");
		setSelectedOJTHead(ojtHead);
		setShowModal(true);
	};

	// Open edit modal
	const handleEdit = (ojtHead: OJTHead) => {
		setModalMode("edit");
		setSelectedOJTHead(ojtHead);
		setFormData({
			first_name: ojtHead.first_name,
			middle_name: ojtHead.middle_name || "",
			last_name: ojtHead.last_name,
			email: ojtHead.user?.email || "",
			contact_number: ojtHead.contact_number || "",
			office_location: ojtHead.office_location || "",
			office_hours: ojtHead.office_hours || "",
		});
		setShowModal(true);
	};

	// Create new OJT Head
	const handleCreate = async (e: React.FormEvent) => {
		e.preventDefault();

		const result = await Swal.fire({
			title: "Assign New OJT Head?",
			html: `
				<p class="text-gray-600">This will create a new OJT Head account.</p>
				<p class="text-red-500 font-semibold mt-2">⚠️ The current OJT Head (if any) will be DISABLED.</p>
			`,
			icon: "warning",
			showCancelButton: true,
			confirmButtonColor: "#16a34a",
			cancelButtonColor: "#6b7280",
			confirmButtonText: "Yes, assign new OJT Head",
			cancelButtonText: "Cancel",
		});

		if (!result.isConfirmed) return;

		try {
			setLoading(true);
			const response = await fetch(`${API_URL}/super-admin/ojt-head`, {
				method: "POST",
				headers: getAuthHeaders(),
				body: JSON.stringify(formData),
			});

			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.message || "Failed to create OJT Head");
			}

			Swal.fire("Success", "New OJT Head assigned successfully! Credentials sent via email.", "success");
			setShowModal(false);
			fetchCurrentOJTHead();
			fetchAllOJTHeads();
		} catch (error: any) {
			Swal.fire("Error", error.message || "Failed to create OJT Head", "error");
		} finally {
			setLoading(false);
		}
	};

	// Update OJT Head
	const handleUpdate = async (e: React.FormEvent) => {
		e.preventDefault();

		if (!selectedOJTHead) return;

		try {
			setLoading(true);
			const response = await fetch(`${API_URL}/super-admin/ojt-head/${selectedOJTHead.ojt_head_id}`, {
				method: "PUT",
				headers: getAuthHeaders(),
				body: JSON.stringify({
					first_name: formData.first_name,
					middle_name: formData.middle_name,
					last_name: formData.last_name,
					contact_number: formData.contact_number,
					office_location: formData.office_location,
					office_hours: formData.office_hours,
				}),
			});

			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.message || "Failed to update OJT Head");
			}

			Swal.fire("Success", "OJT Head updated successfully!", "success");
			setShowModal(false);
			fetchCurrentOJTHead();
			fetchAllOJTHeads();
		} catch (error: any) {
			Swal.fire("Error", error.message || "Failed to update OJT Head", "error");
		} finally {
			setLoading(false);
		}
	};

	// Reset OJT Head Password
	const handleResetPassword = async (ojtHead: OJTHead) => {
		const result = await Swal.fire({
			title: "Reset Password?",
			html: `
				<p class="text-gray-600">Generate a new password for <strong>${ojtHead.first_name} ${ojtHead.last_name}</strong>?</p>
				<p class="text-blue-600 font-semibold mt-2">📧 New credentials will be sent to their email.</p>
			`,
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
			const response = await fetch(`${API_URL}/super-admin/ojt-head/${ojtHead.ojt_head_id}/reset-password`, {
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
				// Email failed but password was reset - show the password
				Swal.fire({
					title: "Password Reset",
					html: `
						<p class="text-yellow-600 mb-2">⚠️ Email could not be sent.</p>
						<p class="text-gray-600 mb-2">Please provide this password to the OJT Head:</p>
						<p class="bg-gray-100 p-3 rounded font-mono text-lg select-all">${data.newPassword}</p>
					`,
					icon: "warning",
				});
			}
		} catch (error: any) {
			Swal.fire("Error", error.message || "Failed to reset password", "error");
		} finally {
			setLoading(false);
		}
	};

	// Reactivate an OJT Head
	const handleReactivate = async (ojtHead: OJTHead) => {
		const result = await Swal.fire({
			title: "Reactivate OJT Head?",
			html: `
				<p class="text-gray-600">Reactivate <strong>${ojtHead.first_name} ${ojtHead.last_name}</strong>?</p>
				<p class="text-red-500 font-semibold mt-2">⚠️ The current active OJT Head will be DISABLED.</p>
			`,
			icon: "warning",
			showCancelButton: true,
			confirmButtonColor: "#16a34a",
			cancelButtonColor: "#6b7280",
			confirmButtonText: "Yes, reactivate",
			cancelButtonText: "Cancel",
		});

		if (!result.isConfirmed) return;

		try {
			setLoading(true);
			const response = await fetch(`${API_URL}/super-admin/ojt-head/${ojtHead.ojt_head_id}/reactivate`, {
				method: "PUT",
				headers: getAuthHeaders(),
			});

			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.message || "Failed to reactivate OJT Head");
			}

			Swal.fire("Success", "OJT Head reactivated successfully!", "success");
			fetchCurrentOJTHead();
			fetchAllOJTHeads();
		} catch (error: any) {
			Swal.fire("Error", error.message || "Failed to reactivate OJT Head", "error");
		} finally {
			setLoading(false);
		}
	};

	// Disable an OJT Head
	const handleDisable = async (ojtHead: OJTHead) => {
		const result = await Swal.fire({
			title: "Disable OJT Head?",
			html: `
				<p class="text-gray-600">Disable <strong>${ojtHead.first_name} ${ojtHead.last_name}</strong>?</p>
				<p class="text-yellow-600 font-semibold mt-2">⚠️ This account will no longer be able to log in.</p>
			`,
			icon: "warning",
			showCancelButton: true,
			confirmButtonColor: "#dc2626",
			cancelButtonColor: "#6b7280",
			confirmButtonText: "Yes, disable",
			cancelButtonText: "Cancel",
		});

		if (!result.isConfirmed) return;

		try {
			setLoading(true);
			const response = await fetch(`${API_URL}/super-admin/ojt-head/${ojtHead.ojt_head_id}/disable`, {
				method: "PUT",
				headers: getAuthHeaders(),
			});

			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.message || "Failed to disable OJT Head");
			}

			Swal.fire("Success", "OJT Head disabled successfully!", "success");
			fetchCurrentOJTHead();
			fetchAllOJTHeads();
		} catch (error: any) {
			Swal.fire("Error", error.message || "Failed to disable OJT Head", "error");
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="space-y-6">
			{/* Current OJT Head Card */}
			<div className="bg-gradient-to-r from-green-50 to-green-100 border border-green-200 rounded-xs p-6">
				<h3 className="text-lg poppins-semibold text-green-800 mb-4 flex items-center gap-2">
					<FaUserTie size={20} /> Current Active OJT Head
				</h3>
				{currentOJTHead ? (
					<div className="flex items-center justify-between">
						<div>
							<p className="text-xl poppins-semibold text-gray-800">
								{currentOJTHead.first_name}{" "}
								{currentOJTHead.middle_name ? `${currentOJTHead.middle_name} ` : ""}
								{currentOJTHead.last_name}
							</p>
							<p className="text-gray-600 poppins-regular">{currentOJTHead.user?.email}</p>
							<p className="text-sm text-gray-500 poppins-regular mt-1">
								Assigned: {new Date(currentOJTHead.createdAt).toLocaleDateString()}
							</p>
						</div>
						<span className="px-4 py-2 bg-green-500 text-white rounded-xs poppins-medium text-sm">
							Active
						</span>
					</div>
				) : (
					<div className="text-center py-4">
						<p className="text-gray-500 poppins-regular">No OJT Head currently assigned</p>
						<button
							onClick={handleOpenCreate}
							className="mt-3 px-4 py-2 bg-green-500 text-white rounded-xs hover:bg-green-600 poppins-medium cursor-pointer flex items-center gap-2 mx-auto">
							<AiOutlinePlus size={18} /> Assign OJT Head
						</button>
					</div>
				)}
			</div>

			{/* Search and Add Button */}
			<div className="bg-gray-50 border border-gray-200 rounded-xs p-4">
				<div className="flex justify-between items-center gap-4">
					<div className="relative flex-1 max-w-md">
						<FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
						<input
							type="text"
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
							placeholder="Search OJT Heads..."
							className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xs focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular bg-white"
						/>
					</div>
					<button
						onClick={handleOpenCreate}
						className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-xs hover:bg-green-600 poppins-medium whitespace-nowrap cursor-pointer">
						<AiOutlinePlus size={18} /> Assign New OJT Head
					</button>
				</div>
			</div>

			{/* OJT Heads History Table */}
			<div className="bg-white border border-gray-200 rounded-xs overflow-hidden shadow-sm">
				<div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
					<h4 className="poppins-semibold text-gray-700">OJT Head History</h4>
				</div>
				<div className="overflow-x-auto">
					<table className="w-full">
						<thead className="bg-gray-50">
							<tr>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">
									Name
								</th>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">
									Email
								</th>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">
									Assigned Date
								</th>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">
									Status
								</th>
								<th className="px-4 py-3 text-center text-xs poppins-semibold text-gray-600 uppercase tracking-wider">
									Actions
								</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-gray-200">
							{loading ? (
								<tr>
									<td colSpan={5} className="p-8 text-center">
										<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500 mx-auto"></div>
									</td>
								</tr>
							) : allOJTHeads.length === 0 ? (
								<tr>
									<td colSpan={5} className="p-8 text-center text-gray-500 poppins-regular">
										No OJT Heads found
									</td>
								</tr>
							) : (
								allOJTHeads.map((ojtHead) => (
									<tr key={ojtHead.ojt_head_id} className="hover:bg-gray-50">
										<td className="px-4 py-3 poppins-regular text-gray-800">
											{ojtHead.first_name}{" "}
											{ojtHead.middle_name ? `${ojtHead.middle_name} ` : ""}
											{ojtHead.last_name}
										</td>
										<td className="px-4 py-3 poppins-regular text-gray-600">
											{ojtHead.user?.email}
										</td>
										<td className="px-4 py-3 poppins-regular text-gray-600">
											{new Date(ojtHead.createdAt).toLocaleDateString()}
										</td>
										<td className="px-4 py-3">
											<span
												className={`px-3 py-1 rounded-xs text-xs poppins-medium ${
													ojtHead.status === "enabled"
														? "bg-green-100 text-green-700"
														: "bg-red-100 text-red-700"
												}`}>
												{ojtHead.status === "enabled" ? "Active" : "Disabled"}
											</span>
										</td>
										<td className="px-4 py-3 text-center">
											<div className="flex items-center justify-center gap-1">
												<button
													onClick={() => handleView(ojtHead)}
													className="p-2 text-blue-500 hover:bg-blue-100 rounded-xs cursor-pointer"
													title="View Profile">
													<AiOutlineEye size={18} />
												</button>
												<button
													onClick={() => handleEdit(ojtHead)}
													className="p-2 text-yellow-500 hover:bg-yellow-100 rounded-xs cursor-pointer"
													title="Edit Profile">
													<AiOutlineEdit size={18} />
												</button>
												<button
													onClick={() => handleResetPassword(ojtHead)}
													className="p-2 text-purple-500 hover:bg-purple-100 rounded-xs cursor-pointer"
													title="Reset Password">
													<FaKey size={16} />
												</button>
												{ojtHead.status === "enabled" ? (
													<button
														onClick={() => handleDisable(ojtHead)}
														className="p-2 text-red-500 hover:bg-red-100 rounded-xs cursor-pointer"
														title="Disable">
														<AiOutlineClose size={18} />
													</button>
												) : (
													<button
														onClick={() => handleReactivate(ojtHead)}
														className="p-2 text-green-500 hover:bg-green-100 rounded-xs cursor-pointer"
														title="Reactivate">
														<AiOutlineCheck size={18} />
													</button>
												)}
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
							Showing {(currentPage - 1) * itemsPerPage + 1} to{" "}
							{Math.min(currentPage * itemsPerPage, pagination.total)} of {pagination.total} entries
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

			{/* Modal */}
			{showModal && (
				<div className="fixed inset-0 flex items-center justify-center z-50">
					<div className="bg-white rounded-xs p-6 w-full max-w-lg shadow-xl max-h-[90vh] overflow-y-auto">
						<h3 className="text-xl poppins-semibold text-gray-800 mb-4">
							{modalMode === "create" && "Assign New OJT Head"}
							{modalMode === "view" && "OJT Head Profile"}
							{modalMode === "edit" && "Edit OJT Head Profile"}
						</h3>

						{/* View Mode */}
						{modalMode === "view" && selectedOJTHead && (
							<div className="space-y-4">
								<div className="bg-gray-50 rounded-xs p-4 space-y-3">
									<div className="flex items-center gap-3">
										<div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
											<FaUserTie className="text-green-600" size={32} />
										</div>
										<div>
											<h4 className="text-lg poppins-semibold text-gray-800">
												{selectedOJTHead.first_name}{" "}
												{selectedOJTHead.middle_name ? `${selectedOJTHead.middle_name} ` : ""}
												{selectedOJTHead.last_name}
											</h4>
											<span
												className={`px-2 py-1 rounded-xs text-xs poppins-medium ${
													selectedOJTHead.status === "enabled"
														? "bg-green-100 text-green-700"
														: "bg-red-100 text-red-700"
												}`}>
												{selectedOJTHead.status === "enabled" ? "Active" : "Disabled"}
											</span>
										</div>
									</div>
								</div>

								<div className="space-y-3">
									<div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xs">
										<FaEnvelope className="text-gray-400" size={18} />
										<div>
											<p className="text-xs text-gray-500 poppins-medium">Email</p>
											<p className="text-gray-800 poppins-regular">
												{selectedOJTHead.user?.email || "Not set"}
											</p>
										</div>
									</div>

									<div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xs">
										<FaPhone className="text-gray-400" size={18} />
										<div>
											<p className="text-xs text-gray-500 poppins-medium">Contact Number</p>
											<p className="text-gray-800 poppins-regular">
												{selectedOJTHead.contact_number || "Not set"}
											</p>
										</div>
									</div>

									<div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xs">
										<FaMapMarkerAlt className="text-gray-400" size={18} />
										<div>
											<p className="text-xs text-gray-500 poppins-medium">Office Location</p>
											<p className="text-gray-800 poppins-regular">
												{selectedOJTHead.office_location || "Not set"}
											</p>
										</div>
									</div>

									<div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xs">
										<FaClock className="text-gray-400" size={18} />
										<div>
											<p className="text-xs text-gray-500 poppins-medium">Office Hours</p>
											<p className="text-gray-800 poppins-regular">
												{selectedOJTHead.office_hours || "Not set"}
											</p>
										</div>
									</div>

									<div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xs">
										<FaUserTie className="text-gray-400" size={18} />
										<div>
											<p className="text-xs text-gray-500 poppins-medium">Assigned Since</p>
											<p className="text-gray-800 poppins-regular">
												{new Date(selectedOJTHead.createdAt).toLocaleDateString("en-US", {
													year: "numeric",
													month: "long",
													day: "numeric",
												})}
											</p>
										</div>
									</div>
								</div>

								<div className="flex justify-end gap-3 pt-2 flex-wrap">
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
											handleResetPassword(selectedOJTHead);
										}}
										className="px-4 py-2 bg-purple-500 text-white rounded-xs hover:bg-purple-600 poppins-medium cursor-pointer flex items-center gap-2">
										<FaKey size={14} /> Reset Password
									</button>
									<button
										type="button"
										onClick={() => handleEdit(selectedOJTHead)}
										className="px-4 py-2 bg-yellow-500 text-white rounded-xs hover:bg-yellow-600 poppins-medium cursor-pointer flex items-center gap-2">
										<AiOutlineEdit size={18} /> Edit Profile
									</button>
								</div>
							</div>
						)}

						{/* Create/Edit Mode */}
						{(modalMode === "create" || modalMode === "edit") && (
							<form onSubmit={modalMode === "create" ? handleCreate : handleUpdate} className="space-y-4">
								<div className="grid grid-cols-2 gap-4">
									<div>
										<label className="block text-sm poppins-medium text-gray-600 mb-1">
											First Name *
										</label>
										<input
											type="text"
											value={formData.first_name}
											onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
											className="w-full border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular"
											required
										/>
									</div>
									<div>
										<label className="block text-sm poppins-medium text-gray-600 mb-1">
											Middle Name
										</label>
										<input
											type="text"
											value={formData.middle_name}
											onChange={(e) => setFormData({ ...formData, middle_name: e.target.value })}
											className="w-full border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular"
										/>
									</div>
								</div>

								<div>
									<label className="block text-sm poppins-medium text-gray-600 mb-1">
										Last Name *
									</label>
									<input
										type="text"
										value={formData.last_name}
										onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
										className="w-full border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular"
										required
									/>
								</div>

								{modalMode === "create" && (
									<div>
										<label className="block text-sm poppins-medium text-gray-600 mb-1">
											Email *
										</label>
										<input
											type="email"
											value={formData.email}
											onChange={(e) => setFormData({ ...formData, email: e.target.value })}
											className="w-full border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular"
											required
										/>
									</div>
								)}

								{modalMode === "edit" && (
									<div>
										<label className="block text-sm poppins-medium text-gray-600 mb-1">
											Email
										</label>
										<input
											type="email"
											value={formData.email}
											className="w-full border border-gray-300 rounded-xs px-3 py-2 bg-gray-100 text-gray-500 poppins-regular"
											disabled
										/>
										<p className="text-xs text-gray-400 mt-1">Email cannot be changed</p>
									</div>
								)}

								<div>
									<label className="block text-sm poppins-medium text-gray-600 mb-1">
										Contact Number
									</label>
									<input
										type="text"
										value={formData.contact_number}
										onChange={(e) => setFormData({ ...formData, contact_number: e.target.value })}
										className="w-full border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular"
										placeholder="e.g., +63 912 345 6789"
									/>
								</div>

								<div>
									<label className="block text-sm poppins-medium text-gray-600 mb-1">
										Office Location
									</label>
									<input
										type="text"
										value={formData.office_location}
										onChange={(e) => setFormData({ ...formData, office_location: e.target.value })}
										className="w-full border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular"
										placeholder="e.g., Room 201, Admin Building"
									/>
								</div>

								<div>
									<label className="block text-sm poppins-medium text-gray-600 mb-1">
										Office Hours
									</label>
									<input
										type="text"
										value={formData.office_hours}
										onChange={(e) => setFormData({ ...formData, office_hours: e.target.value })}
										className="w-full border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular"
										placeholder="e.g., Mon-Fri 8:00 AM - 5:00 PM"
									/>
								</div>

								{modalMode === "create" && (
									<div className="bg-yellow-50 border border-yellow-200 rounded-xs p-3">
										<p className="text-sm text-yellow-700 poppins-regular">
											⚠️ <strong>Note:</strong> Assigning a new OJT Head will automatically disable
											the current active OJT Head (if any). Login credentials will be sent via email.
										</p>
									</div>
								)}

								<div className="flex justify-end gap-3 pt-2">
									<button
										type="button"
										onClick={() => setShowModal(false)}
										className="px-4 py-2 border border-gray-300 rounded-xs text-gray-600 hover:bg-gray-100 poppins-medium cursor-pointer">
										Cancel
									</button>
									<button
										type="submit"
										disabled={loading}
										className="px-4 py-2 bg-green-500 text-white rounded-xs hover:bg-green-600 poppins-medium cursor-pointer disabled:opacity-50">
										{loading
											? modalMode === "create"
												? "Assigning..."
												: "Saving..."
											: modalMode === "create"
											? "Assign OJT Head"
											: "Save Changes"}
									</button>
								</div>
							</form>
						)}
					</div>
				</div>
			)}
		</div>
	);
};

export default OJTHeadTab;

