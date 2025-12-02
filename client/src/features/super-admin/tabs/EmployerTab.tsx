import { useState, useEffect, useCallback } from "react";
import Swal from "sweetalert2";
import { FaBuilding, FaChevronLeft, FaChevronRight, FaSearch, FaEnvelope, FaKey, FaPhone, FaMapMarkerAlt } from "react-icons/fa";
import { AiOutlineCheck, AiOutlineClose, AiOutlineEye } from "react-icons/ai";

interface Employer {
	employer_id: number;
	company_name: string;
	contact_person: string | null;
	contact_email: string | null;
	contact_phone: string | null;
	industry_id: number | null;
	status: string;
	createdAt: string;
	user?: {
		user_id: number;
		email: string;
		role: string;
		status: string;
	};
	industry?: {
		industry_id: number;
		industry_name: string;
	};
}

interface Industry {
	industry_id: number;
	industry_name: string;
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

const EmployerTab = () => {
	const [loading, setLoading] = useState(false);
	const [employers, setEmployers] = useState<Employer[]>([]);
	const [pagination, setPagination] = useState<Pagination | null>(null);
	const [searchTerm, setSearchTerm] = useState("");
	const debouncedSearch = useDebounce(searchTerm, 400);
	const [currentPage, setCurrentPage] = useState(1);
	const [itemsPerPage, setItemsPerPage] = useState(10);
	const [industryFilter, setIndustryFilter] = useState("");
	const [industries, setIndustries] = useState<Industry[]>([]);
	const [showModal, setShowModal] = useState(false);
	const [selectedEmployer, setSelectedEmployer] = useState<Employer | null>(null);

	const fetchIndustries = async () => {
		try {
			const response = await fetch(`${API_URL}/dropdowns/industries`);
			if (!response.ok) throw new Error("Failed to fetch industries");
			const data = await response.json();
			setIndustries(data || []);
		} catch (error) {
			console.error("Error fetching industries:", error);
		}
	};

	const fetchEmployers = useCallback(async () => {
		try {
			setLoading(true);
			const params = new URLSearchParams({
				page: currentPage.toString(),
				limit: itemsPerPage.toString(),
			});
			if (debouncedSearch) params.append("search", debouncedSearch);
			if (industryFilter) params.append("industry_id", industryFilter);

			const response = await fetch(`${API_URL}/super-admin/employers?${params}`, {
				headers: getAuthHeaders(),
			});
			if (!response.ok) throw new Error("Failed to fetch Employers");
			const result = await response.json();
			setEmployers(result.data || []);
			setPagination(result.pagination || null);
		} catch (error: any) {
			console.error(error);
			Swal.fire("Error", error.message || "Failed to load Employers", "error");
		} finally {
			setLoading(false);
		}
	}, [currentPage, itemsPerPage, debouncedSearch, industryFilter]);

	useEffect(() => {
		fetchIndustries();
	}, []);

	useEffect(() => {
		fetchEmployers();
	}, [fetchEmployers]);

	useEffect(() => {
		setCurrentPage(1);
	}, [debouncedSearch, industryFilter]);

	const handleView = (employer: Employer) => {
		setSelectedEmployer(employer);
		setShowModal(true);
	};

	const handleToggleStatus = async (employer: Employer) => {
		const action = employer.status === "enabled" ? "disable" : "enable";
		const result = await Swal.fire({
			title: `${action === "disable" ? "Disable" : "Enable"} Company?`,
			html: `<p class="text-gray-600">${action === "disable" ? "Disable" : "Enable"} <strong>${employer.company_name}</strong>?</p>`,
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
			const response = await fetch(`${API_URL}/super-admin/employers/${employer.employer_id}/toggle-status`, {
				method: "PUT",
				headers: getAuthHeaders(),
			});

			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.message || "Failed to toggle status");
			}

			Swal.fire("Success", `Company ${action}d successfully!`, "success");
			fetchEmployers();
		} catch (error: any) {
			Swal.fire("Error", error.message || "Failed to toggle status", "error");
		} finally {
			setLoading(false);
		}
	};

	const handleResetPassword = async (employer: Employer) => {
		const result = await Swal.fire({
			title: "Reset Password?",
			html: `<p class="text-gray-600">Generate a new password for <strong>${employer.company_name}</strong>?</p><p class="text-blue-600 font-semibold mt-2">📧 New credentials will be sent to their email.</p>`,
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
			const response = await fetch(`${API_URL}/super-admin/employers/${employer.employer_id}/reset-password`, {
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
					html: `<p class="text-yellow-600 mb-2">⚠️ Email could not be sent.</p><p class="text-gray-600 mb-2">Please provide this password to the Company:</p><p class="bg-gray-100 p-3 rounded font-mono text-lg select-all">${data.newPassword}</p>`,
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
			{/* Search and Filters */}
			<div className="bg-gray-50 border border-gray-200 rounded-xs p-4 space-y-3">
				<div className="flex justify-between items-center gap-4">
					<div className="relative flex-1 max-w-md">
						<FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
						<input
							type="text"
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
							placeholder="Search Companies..."
							className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xs focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular bg-white"
						/>
					</div>
				</div>
				<div className="flex flex-wrap items-center gap-3 pt-2 border-t border-gray-200">
					<span className="text-sm poppins-medium text-gray-500">Filter by:</span>
					<select
						value={industryFilter}
						onChange={(e) => setIndustryFilter(e.target.value)}
						className="border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular cursor-pointer text-sm bg-white">
						<option value="">All Industries</option>
						{industries.map((industry) => (
							<option key={industry.industry_id} value={industry.industry_id}>
								{industry.industry_name}
							</option>
						))}
					</select>
					{industryFilter && (
						<button
							onClick={() => setIndustryFilter("")}
							className="text-sm text-red-500 hover:text-red-700 poppins-medium cursor-pointer underline">
							Clear Filter
						</button>
					)}
				</div>
			</div>

			{/* Table */}
			<div className="bg-white border border-gray-200 rounded-xs overflow-hidden shadow-sm">
				<div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
					<h4 className="poppins-semibold text-gray-700">Companies</h4>
				</div>
				<div className="overflow-x-auto">
					<table className="w-full">
						<thead className="bg-gray-50">
							<tr>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Company Name</th>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Email</th>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Industry</th>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Status</th>
								<th className="px-4 py-3 text-center text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Actions</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-gray-200">
							{loading ? (
								<tr>
									<td colSpan={5} className="p-8 text-center">
										<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500 mx-auto"></div>
									</td>
								</tr>
							) : employers.length === 0 ? (
								<tr>
									<td colSpan={5} className="p-8 text-center text-gray-500 poppins-regular">No Companies found</td>
								</tr>
							) : (
								employers.map((employer) => (
									<tr key={employer.employer_id} className="hover:bg-gray-50">
										<td className="px-4 py-3 poppins-regular text-gray-800">{employer.company_name}</td>
										<td className="px-4 py-3 poppins-regular text-gray-600">{employer.user?.email}</td>
										<td className="px-4 py-3 poppins-regular text-gray-600">{employer.industry?.industry_name || "N/A"}</td>
										<td className="px-4 py-3">
											<span
												className={`px-3 py-1 rounded-xs text-xs poppins-medium ${
													employer.status === "enabled"
														? "bg-green-100 text-green-700"
														: "bg-red-100 text-red-700"
												}`}>
												{employer.status === "enabled" ? "Active" : "Disabled"}
											</span>
										</td>
										<td className="px-4 py-3 text-center">
											<div className="flex items-center justify-center gap-1">
												<button
													onClick={() => handleView(employer)}
													className="p-2 text-blue-500 hover:bg-blue-100 rounded-xs cursor-pointer"
													title="View Profile">
													<AiOutlineEye size={18} />
												</button>
												<button
													onClick={() => handleResetPassword(employer)}
													className="p-2 text-purple-500 hover:bg-purple-100 rounded-xs cursor-pointer"
													title="Reset Password">
													<FaKey size={16} />
												</button>
												<button
													onClick={() => handleToggleStatus(employer)}
													className={`p-2 rounded-xs cursor-pointer ${
														employer.status === "enabled"
															? "text-red-500 hover:bg-red-100"
															: "text-green-500 hover:bg-green-100"
													}`}
													title={employer.status === "enabled" ? "Disable" : "Enable"}>
													{employer.status === "enabled" ? <AiOutlineClose size={18} /> : <AiOutlineCheck size={18} />}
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

			{/* Pagination - Same as StudentTraineeTab */}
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
			{showModal && selectedEmployer && (
				<div className="fixed inset-0 flex items-center justify-center z-50">
					<div className="bg-white rounded-xs p-6 w-full max-w-lg shadow-xl max-h-[90vh] overflow-y-auto">
						<h3 className="text-xl poppins-semibold text-gray-800 mb-4">Company Profile</h3>
						<div className="space-y-4">
							<div className="bg-gray-50 rounded-xs p-4 space-y-3">
								<div className="flex items-center gap-3">
									<div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
										<FaBuilding className="text-blue-600" size={32} />
									</div>
									<div>
										<h4 className="text-lg poppins-semibold text-gray-800">{selectedEmployer.company_name}</h4>
										<span
											className={`px-2 py-1 rounded-xs text-xs poppins-medium ${
												selectedEmployer.status === "enabled"
													? "bg-green-100 text-green-700"
													: "bg-red-100 text-red-700"
											}`}>
											{selectedEmployer.status === "enabled" ? "Active" : "Disabled"}
										</span>
									</div>
								</div>
							</div>
							<div className="space-y-3">
								<div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xs">
									<FaEnvelope className="text-gray-400" size={18} />
									<div>
										<p className="text-xs text-gray-500 poppins-medium">Email</p>
										<p className="text-gray-800 poppins-regular">{selectedEmployer.user?.email || "Not set"}</p>
									</div>
								</div>
								{selectedEmployer.contact_person && (
									<div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xs">
										<FaBuilding className="text-gray-400" size={18} />
										<div>
											<p className="text-xs text-gray-500 poppins-medium">Contact Person</p>
											<p className="text-gray-800 poppins-regular">{selectedEmployer.contact_person}</p>
										</div>
									</div>
								)}
								{selectedEmployer.contact_email && (
									<div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xs">
										<FaEnvelope className="text-gray-400" size={18} />
										<div>
											<p className="text-xs text-gray-500 poppins-medium">Contact Email</p>
											<p className="text-gray-800 poppins-regular">{selectedEmployer.contact_email}</p>
										</div>
									</div>
								)}
								{selectedEmployer.contact_phone && (
									<div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xs">
										<FaPhone className="text-gray-400" size={18} />
										<div>
											<p className="text-xs text-gray-500 poppins-medium">Contact Phone</p>
											<p className="text-gray-800 poppins-regular">{selectedEmployer.contact_phone}</p>
										</div>
									</div>
								)}
								{selectedEmployer.industry && (
									<div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xs">
										<FaBuilding className="text-gray-400" size={18} />
										<div>
											<p className="text-xs text-gray-500 poppins-medium">Industry</p>
											<p className="text-gray-800 poppins-regular">{selectedEmployer.industry.industry_name}</p>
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
										handleResetPassword(selectedEmployer);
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

export default EmployerTab;

