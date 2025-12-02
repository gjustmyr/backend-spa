import { useState, useEffect, useCallback } from "react";
import Swal from "sweetalert2";
import { FaUsers, FaChevronLeft, FaChevronRight, FaSearch, FaPhone, FaEnvelope, FaMapMarkerAlt, FaClock, FaKey, FaUserTie } from "react-icons/fa";
import { AiOutlinePlus, AiOutlineCheck, AiOutlineClose, AiOutlineEye, AiOutlineEdit } from "react-icons/ai";

interface OJTCoordinator {
	ojt_coordinator_id: number;
	first_name: string;
	middle_name: string | null;
	last_name: string;
	user_id: number;
	ojt_head_id: number;
	department_id: number;
	status: string;
	createdAt: string;
	user?: {
		user_id: number;
		email: string;
		role: string;
		status: string;
	};
	department?: {
		department_id: number;
		department_name: string;
		department_abbv: string;
	};
	ojt_head?: {
		ojt_head_id: number;
		first_name: string;
		last_name: string;
	};
}

interface Department {
	department_id: number;
	department_name: string;
	department_abbv: string;
}

interface OJTHead {
	ojt_head_id: number;
	first_name: string;
	last_name: string;
	status: string;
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

const OJTCoordinatorTab = () => {
	const [loading, setLoading] = useState(false);
	const [coordinators, setCoordinators] = useState<OJTCoordinator[]>([]);
	const [pagination, setPagination] = useState<Pagination | null>(null);

	// Search and pagination
	const [searchTerm, setSearchTerm] = useState("");
	const debouncedSearch = useDebounce(searchTerm, 400);
	const [currentPage, setCurrentPage] = useState(1);
	const [itemsPerPage, setItemsPerPage] = useState(10);

	// Filters
	const [departmentFilter, setDepartmentFilter] = useState("");
	const [ojtHeadFilter, setOjtHeadFilter] = useState("");

	// Dropdown data
	const [departments, setDepartments] = useState<Department[]>([]);
	const [ojtHeads, setOjtHeads] = useState<OJTHead[]>([]);

	// Modal state
	const [showModal, setShowModal] = useState(false);
	const [modalMode, setModalMode] = useState<"create" | "view" | "edit">("create");
	const [selectedCoordinator, setSelectedCoordinator] = useState<OJTCoordinator | null>(null);
	const [formData, setFormData] = useState({
		first_name: "",
		middle_name: "",
		last_name: "",
		email: "",
		department_id: "",
		ojt_head_id: "",
	});

	// Fetch dropdown data
	const fetchDropdownData = async () => {
		try {
			const [deptRes, headRes] = await Promise.all([
				fetch(`${API_URL}/super-admin/departments?all=true`, { headers: getAuthHeaders() }),
				fetch(`${API_URL}/super-admin/ojt-heads?all=true`, { headers: getAuthHeaders() }),
			]);
			const [deptData, headData] = await Promise.all([deptRes.json(), headRes.json()]);
			setDepartments(deptData.data || []);
			setOjtHeads((headData.data || []).filter((h: OJTHead) => h.status === "enabled"));
		} catch (error) {
			console.error("Error fetching dropdown data:", error);
		}
	};

	// Fetch paginated coordinators
	const fetchCoordinators = useCallback(async () => {
		try {
			setLoading(true);
			const params = new URLSearchParams({
				page: currentPage.toString(),
				limit: itemsPerPage.toString(),
			});
			if (debouncedSearch) params.append("search", debouncedSearch);
			if (departmentFilter) params.append("department_id", departmentFilter);
			if (ojtHeadFilter) params.append("ojt_head_id", ojtHeadFilter);

			const response = await fetch(`${API_URL}/super-admin/ojt-coordinators?${params}`, {
				headers: getAuthHeaders(),
			});
			if (!response.ok) throw new Error("Failed to fetch OJT Coordinators");
			const result = await response.json();
			setCoordinators(result.data || []);
			setPagination(result.pagination || null);
		} catch (error: any) {
			console.error(error);
			Swal.fire("Error", error.message || "Failed to load OJT Coordinators", "error");
		} finally {
			setLoading(false);
		}
	}, [currentPage, itemsPerPage, debouncedSearch, departmentFilter, ojtHeadFilter]);

	useEffect(() => {
		fetchDropdownData();
	}, []);

	useEffect(() => {
		fetchCoordinators();
	}, [fetchCoordinators]);

	useEffect(() => {
		setCurrentPage(1);
	}, [debouncedSearch, departmentFilter, ojtHeadFilter]);

	// Open create modal
	const handleOpenCreate = () => {
		setModalMode("create");
		setSelectedCoordinator(null);
		setFormData({
			first_name: "",
			middle_name: "",
			last_name: "",
			email: "",
			department_id: "",
			ojt_head_id: "",
		});
		setShowModal(true);
	};

	// Open view modal
	const handleView = (coordinator: OJTCoordinator) => {
		setModalMode("view");
		setSelectedCoordinator(coordinator);
		setShowModal(true);
	};

	// Open edit modal
	const handleEdit = (coordinator: OJTCoordinator) => {
		setModalMode("edit");
		setSelectedCoordinator(coordinator);
		setFormData({
			first_name: coordinator.first_name,
			middle_name: coordinator.middle_name || "",
			last_name: coordinator.last_name,
			email: coordinator.user?.email || "",
			department_id: coordinator.department_id.toString(),
			ojt_head_id: coordinator.ojt_head_id.toString(),
		});
		setShowModal(true);
	};

	// Create coordinator
	const handleCreate = async (e: React.FormEvent) => {
		e.preventDefault();

		try {
			setLoading(true);
			const response = await fetch(`${API_URL}/super-admin/ojt-coordinators`, {
				method: "POST",
				headers: getAuthHeaders(),
				body: JSON.stringify(formData),
			});

			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.message || "Failed to create OJT Coordinator");
			}

			Swal.fire("Success", "OJT Coordinator created successfully! Credentials sent via email.", "success");
			setShowModal(false);
			fetchCoordinators();
			fetchDropdownData();
		} catch (error: any) {
			Swal.fire("Error", error.message || "Failed to create OJT Coordinator", "error");
		} finally {
			setLoading(false);
		}
	};

	// Update coordinator
	const handleUpdate = async (e: React.FormEvent) => {
		e.preventDefault();

		if (!selectedCoordinator) return;

		try {
			setLoading(true);
			const response = await fetch(`${API_URL}/super-admin/ojt-coordinators/${selectedCoordinator.ojt_coordinator_id}`, {
				method: "PUT",
				headers: getAuthHeaders(),
				body: JSON.stringify({
					first_name: formData.first_name,
					middle_name: formData.middle_name,
					last_name: formData.last_name,
					department_id: formData.department_id,
					ojt_head_id: formData.ojt_head_id,
				}),
			});

			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.message || "Failed to update OJT Coordinator");
			}

			Swal.fire("Success", "OJT Coordinator updated successfully!", "success");
			setShowModal(false);
			fetchCoordinators();
		} catch (error: any) {
			Swal.fire("Error", error.message || "Failed to update OJT Coordinator", "error");
		} finally {
			setLoading(false);
		}
	};

	// Toggle status
	const handleToggleStatus = async (coordinator: OJTCoordinator) => {
		const action = coordinator.status === "enabled" ? "disable" : "enable";
		const result = await Swal.fire({
			title: `${action === "disable" ? "Disable" : "Enable"} OJT Coordinator?`,
			html: `
				<p class="text-gray-600">${action === "disable" ? "Disable" : "Enable"} <strong>${coordinator.first_name} ${coordinator.last_name}</strong>?</p>
			`,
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
			const response = await fetch(`${API_URL}/super-admin/ojt-coordinators/${coordinator.ojt_coordinator_id}/toggle-status`, {
				method: "PUT",
				headers: getAuthHeaders(),
			});

			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.message || "Failed to toggle status");
			}

			Swal.fire("Success", `OJT Coordinator ${action}d successfully!`, "success");
			fetchCoordinators();
		} catch (error: any) {
			Swal.fire("Error", error.message || "Failed to toggle status", "error");
		} finally {
			setLoading(false);
		}
	};

	// Reset password
	const handleResetPassword = async (coordinator: OJTCoordinator) => {
		const result = await Swal.fire({
			title: "Reset Password?",
			html: `
				<p class="text-gray-600">Generate a new password for <strong>${coordinator.first_name} ${coordinator.last_name}</strong>?</p>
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
			const response = await fetch(`${API_URL}/super-admin/ojt-coordinators/${coordinator.ojt_coordinator_id}/reset-password`, {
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
					html: `
						<p class="text-yellow-600 mb-2">⚠️ Email could not be sent.</p>
						<p class="text-gray-600 mb-2">Please provide this password to the OJT Coordinator:</p>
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

	return (
		<div className="space-y-6">
			{/* Search, Filters, and Add button */}
			<div className="bg-gray-50 border border-gray-200 rounded-xs p-4 space-y-3">
				<div className="flex justify-between items-center gap-4">
					<div className="relative flex-1 max-w-md">
						<FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
						<input
							type="text"
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
							placeholder="Search OJT Coordinators..."
							className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xs focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular bg-white"
						/>
					</div>
					<button
						onClick={handleOpenCreate}
						className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-xs hover:bg-green-600 poppins-medium whitespace-nowrap cursor-pointer">
						<AiOutlinePlus size={18} /> Add OJT Coordinator
					</button>
				</div>

				<div className="flex flex-wrap items-center gap-3 pt-2 border-t border-gray-200">
					<span className="text-sm poppins-medium text-gray-500">Filter by:</span>
					<select
						value={departmentFilter}
						onChange={(e) => setDepartmentFilter(e.target.value)}
						className="border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular cursor-pointer text-sm bg-white">
						<option value="">All Departments</option>
						{departments.map((dept) => (
							<option key={dept.department_id} value={dept.department_id}>
								{dept.department_abbv} - {dept.department_name}
							</option>
						))}
					</select>
					<select
						value={ojtHeadFilter}
						onChange={(e) => setOjtHeadFilter(e.target.value)}
						className="border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular cursor-pointer text-sm bg-white">
						<option value="">All OJT Heads</option>
						{ojtHeads.map((head) => (
							<option key={head.ojt_head_id} value={head.ojt_head_id}>
								{head.first_name} {head.last_name}
							</option>
						))}
					</select>
					{(departmentFilter || ojtHeadFilter) && (
						<button
							onClick={() => {
								setDepartmentFilter("");
								setOjtHeadFilter("");
							}}
							className="text-sm text-red-500 hover:text-red-700 poppins-medium cursor-pointer underline">
							Clear Filters
						</button>
					)}
				</div>
			</div>

			{/* Table */}
			<div className="bg-white border border-gray-200 rounded-xs overflow-hidden shadow-sm">
				<div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
					<h4 className="poppins-semibold text-gray-700">OJT Coordinators</h4>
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
									Department
								</th>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">
									OJT Head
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
									<td colSpan={6} className="p-8 text-center">
										<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500 mx-auto"></div>
									</td>
								</tr>
							) : coordinators.length === 0 ? (
								<tr>
									<td colSpan={6} className="p-8 text-center text-gray-500 poppins-regular">
										No OJT Coordinators found
									</td>
								</tr>
							) : (
								coordinators.map((coordinator) => (
									<tr key={coordinator.ojt_coordinator_id} className="hover:bg-gray-50">
										<td className="px-4 py-3 poppins-regular text-gray-800">
											{coordinator.first_name}{" "}
											{coordinator.middle_name ? `${coordinator.middle_name} ` : ""}
											{coordinator.last_name}
										</td>
										<td className="px-4 py-3 poppins-regular text-gray-600">
											{coordinator.user?.email}
										</td>
										<td className="px-4 py-3 poppins-regular text-gray-600">
											{coordinator.department?.department_abbv}
										</td>
										<td className="px-4 py-3 poppins-regular text-gray-600">
											{coordinator.ojt_head?.first_name} {coordinator.ojt_head?.last_name}
										</td>
										<td className="px-4 py-3">
											<span
												className={`px-3 py-1 rounded-xs text-xs poppins-medium ${
													coordinator.status === "enabled"
														? "bg-green-100 text-green-700"
														: "bg-red-100 text-red-700"
												}`}>
												{coordinator.status === "enabled" ? "Active" : "Disabled"}
											</span>
										</td>
										<td className="px-4 py-3 text-center">
											<div className="flex items-center justify-center gap-1">
												<button
													onClick={() => handleView(coordinator)}
													className="p-2 text-blue-500 hover:bg-blue-100 rounded-xs cursor-pointer"
													title="View Profile">
													<AiOutlineEye size={18} />
												</button>
												<button
													onClick={() => handleEdit(coordinator)}
													className="p-2 text-yellow-500 hover:bg-yellow-100 rounded-xs cursor-pointer"
													title="Edit Profile">
													<AiOutlineEdit size={18} />
												</button>
												<button
													onClick={() => handleResetPassword(coordinator)}
													className="p-2 text-purple-500 hover:bg-purple-100 rounded-xs cursor-pointer"
													title="Reset Password">
													<FaKey size={16} />
												</button>
												<button
													onClick={() => handleToggleStatus(coordinator)}
													className={`p-2 rounded-xs cursor-pointer ${
														coordinator.status === "enabled"
															? "text-red-500 hover:bg-red-100"
															: "text-green-500 hover:bg-green-100"
													}`}
													title={coordinator.status === "enabled" ? "Disable" : "Enable"}>
													{coordinator.status === "enabled" ? (
														<AiOutlineClose size={18} />
													) : (
														<AiOutlineCheck size={18} />
													)}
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
							{modalMode === "create" && "Add New OJT Coordinator"}
							{modalMode === "view" && "OJT Coordinator Profile"}
							{modalMode === "edit" && "Edit OJT Coordinator"}
						</h3>

						{/* View Mode */}
						{modalMode === "view" && selectedCoordinator && (
							<div className="space-y-4">
								<div className="bg-gray-50 rounded-xs p-4 space-y-3">
									<div className="flex items-center gap-3">
										<div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
											<FaUsers className="text-green-600" size={32} />
										</div>
										<div>
											<h4 className="text-lg poppins-semibold text-gray-800">
												{selectedCoordinator.first_name}{" "}
												{selectedCoordinator.middle_name ? `${selectedCoordinator.middle_name} ` : ""}
												{selectedCoordinator.last_name}
											</h4>
											<span
												className={`px-2 py-1 rounded-xs text-xs poppins-medium ${
													selectedCoordinator.status === "enabled"
														? "bg-green-100 text-green-700"
														: "bg-red-100 text-red-700"
												}`}>
												{selectedCoordinator.status === "enabled" ? "Active" : "Disabled"}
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
												{selectedCoordinator.user?.email || "Not set"}
											</p>
										</div>
									</div>

									<div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xs">
										<FaUserTie className="text-gray-400" size={18} />
										<div>
											<p className="text-xs text-gray-500 poppins-medium">Department</p>
											<p className="text-gray-800 poppins-regular">
												{selectedCoordinator.department?.department_abbv} - {selectedCoordinator.department?.department_name}
											</p>
										</div>
									</div>

									<div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xs">
										<FaUserTie className="text-gray-400" size={18} />
										<div>
											<p className="text-xs text-gray-500 poppins-medium">OJT Head</p>
											<p className="text-gray-800 poppins-regular">
												{selectedCoordinator.ojt_head?.first_name} {selectedCoordinator.ojt_head?.last_name}
											</p>
										</div>
									</div>

									<div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xs">
										<FaUsers className="text-gray-400" size={18} />
										<div>
											<p className="text-xs text-gray-500 poppins-medium">Assigned Since</p>
											<p className="text-gray-800 poppins-regular">
												{new Date(selectedCoordinator.createdAt).toLocaleDateString("en-US", {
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
											handleResetPassword(selectedCoordinator);
										}}
										className="px-4 py-2 bg-purple-500 text-white rounded-xs hover:bg-purple-600 poppins-medium cursor-pointer flex items-center gap-2">
										<FaKey size={14} /> Reset Password
									</button>
									<button
										type="button"
										onClick={() => handleEdit(selectedCoordinator)}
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
										Department *
									</label>
									<select
										value={formData.department_id}
										onChange={(e) => setFormData({ ...formData, department_id: e.target.value })}
										className="w-full border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular cursor-pointer"
										required>
										<option value="">Select Department</option>
										{departments.map((dept) => (
											<option key={dept.department_id} value={dept.department_id}>
												{dept.department_abbv} - {dept.department_name}
											</option>
										))}
									</select>
								</div>

								<div>
									<label className="block text-sm poppins-medium text-gray-600 mb-1">
										OJT Head *
									</label>
									<select
										value={formData.ojt_head_id}
										onChange={(e) => setFormData({ ...formData, ojt_head_id: e.target.value })}
										className="w-full border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular cursor-pointer"
										required>
										<option value="">Select OJT Head</option>
										{ojtHeads.map((head) => (
											<option key={head.ojt_head_id} value={head.ojt_head_id}>
												{head.first_name} {head.last_name}
											</option>
										))}
									</select>
									{ojtHeads.length === 0 && (
										<p className="text-xs text-red-500 mt-1">⚠️ No active OJT Head found. Please assign an OJT Head first.</p>
									)}
								</div>

								<div className="flex justify-end gap-3 pt-2">
									<button
										type="button"
										onClick={() => setShowModal(false)}
										className="px-4 py-2 border border-gray-300 rounded-xs text-gray-600 hover:bg-gray-100 poppins-medium cursor-pointer">
										Cancel
									</button>
									<button
										type="submit"
										disabled={loading || ojtHeads.length === 0}
										className="px-4 py-2 bg-green-500 text-white rounded-xs hover:bg-green-600 poppins-medium cursor-pointer disabled:opacity-50">
										{loading
											? modalMode === "create"
												? "Creating..."
												: "Saving..."
											: modalMode === "create"
											? "Create Coordinator"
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

export default OJTCoordinatorTab;

