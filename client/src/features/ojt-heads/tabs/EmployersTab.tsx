import { useState, useEffect, useCallback } from "react";
import Swal from "sweetalert2";
import {
	FaChevronLeft,
	FaChevronRight,
	FaSearch,
	FaBuilding,
	FaEnvelope,
	FaFileContract,
	FaPlus,
	FaSync,
	FaBan,
	FaCheckCircle,
} from "react-icons/fa";
import { AiOutlineEye } from "react-icons/ai";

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
	moa?: {
		moa_id: number;
		document_url: string;
		signed_date: string;
		expiration_date: string;
		status: string;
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

const EmployerTabs = () => {
	const [loading, setLoading] = useState(false);
	const [employers, setEmployers] = useState<Employer[]>([]);
	const [pagination, setPagination] = useState<Pagination | null>(null);
	const [searchTerm, setSearchTerm] = useState("");
	const debouncedSearch = useDebounce(searchTerm, 400);
	const [currentPage, setCurrentPage] = useState(1);
	const [itemsPerPage, setItemsPerPage] = useState(10);
	const [statusFilter, setStatusFilter] = useState("");
	const [industryFilter, setIndustryFilter] = useState("");
	const [industries, setIndustries] = useState<Industry[]>([]);
	const [showViewModal, setShowViewModal] = useState(false);
	const [showRenewModal, setShowRenewModal] = useState(false);
	const [showAddModal, setShowAddModal] = useState(false);
	const [selectedEmployer, setSelectedEmployer] = useState<Employer | null>(
		null
	);
	const [moaFile, setMoaFile] = useState<File | null>(null);
	const [renewData, setRenewData] = useState({
		signed_date: "",
		expiration_date: "",
	});
	const [addCompanyData, setAddCompanyData] = useState({
		company_name: "",
		contact_email: "",
		industry_id: "",
		moa_file: null as File | null,
		signed_date: "",
		expiration_date: "",
	});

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
			if (statusFilter) params.append("status", statusFilter);
			if (industryFilter) params.append("industry_id", industryFilter);

			const response = await fetch(`${API_URL}/ojt-head/companies?${params}`, {
				headers: getAuthHeaders(),
			});
			if (!response.ok) throw new Error("Failed to fetch companies");
			const result = await response.json();
			setEmployers(result.data || []);
			setPagination(result.pagination || null);
		} catch (error: any) {
			console.error(error);
			Swal.fire("Error", error.message || "Failed to load companies", "error");
		} finally {
			setLoading(false);
		}
	}, [
		currentPage,
		itemsPerPage,
		debouncedSearch,
		statusFilter,
		industryFilter,
	]);

	useEffect(() => {
		fetchIndustries();
	}, []);

	useEffect(() => {
		fetchEmployers();
	}, [fetchEmployers]);

	useEffect(() => {
		setCurrentPage(1);
	}, [debouncedSearch, statusFilter, industryFilter]);

	const handleView = async (employer: Employer) => {
		try {
			const response = await fetch(
				`${API_URL}/ojt-head/companies/${employer.employer_id}`,
				{
					headers: getAuthHeaders(),
				}
			);
			if (!response.ok) throw new Error("Failed to fetch company details");
			const data = await response.json();
			setSelectedEmployer(data);
			setShowViewModal(true);
		} catch (error: any) {
			Swal.fire(
				"Error",
				error.message || "Failed to load company details",
				"error"
			);
		}
	};

	const handleToggleStatus = async (employer: Employer) => {
		const action = employer.status === "enabled" ? "disable" : "enable";
		const result = await Swal.fire({
			title: `${action === "disable" ? "Disable" : "Enable"} Company?`,
			html: `<p class="text-gray-600">${
				action === "disable" ? "Disable" : "Enable"
			} <strong>${employer.company_name}</strong>?</p>`,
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
			const response = await fetch(
				`${API_URL}/ojt-head/companies/${employer.employer_id}/toggle-status`,
				{
					method: "PUT",
					headers: getAuthHeaders(),
				}
			);

			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.message || "Failed to toggle status");
			}

			await Swal.fire("Success", `Company ${action}d successfully`, "success");
			fetchEmployers();
		} catch (error: any) {
			Swal.fire("Error", error.message || "Failed to toggle status", "error");
		} finally {
			setLoading(false);
		}
	};

	const handleRenewMOA = (employer: Employer) => {
		setSelectedEmployer(employer);
		setRenewData({ signed_date: "", expiration_date: "" });
		setMoaFile(null);
		setShowRenewModal(true);
	};

	const submitRenewMOA = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!selectedEmployer || !moaFile) {
			Swal.fire("Error", "Please upload MOA file", "error");
			return;
		}

		try {
			setLoading(true);
			const formData = new FormData();
			formData.append("moa_file", moaFile);
			formData.append("signed_date", renewData.signed_date);
			formData.append("expiration_date", renewData.expiration_date);

			const response = await fetch(
				`${API_URL}/ojt-head/companies/${selectedEmployer.employer_id}/renew-moa`,
				{
					method: "POST",
					headers: {
						Authorization: `Bearer ${localStorage.getItem("authToken")}`,
					},
					body: formData,
				}
			);

			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.message || "Failed to renew MOA");
			}

			await Swal.fire("Success", "MOA renewed successfully", "success");
			setShowRenewModal(false);
			fetchEmployers();
		} catch (error: any) {
			Swal.fire("Error", error.message || "Failed to renew MOA", "error");
		} finally {
			setLoading(false);
		}
	};

	const handleAddCompany = async (e: React.FormEvent) => {
		e.preventDefault();

		// Validation
		if (!addCompanyData.company_name.trim()) {
			Swal.fire("Error", "Company name is required", "error");
			return;
		}
		if (!addCompanyData.contact_email.trim()) {
			Swal.fire("Error", "Contact email is required", "error");
			return;
		}
		if (!addCompanyData.industry_id) {
			Swal.fire("Error", "Industry is required", "error");
			return;
		}
		if (!addCompanyData.moa_file) {
			Swal.fire("Error", "MOA file is required", "error");
			return;
		}
		if (!addCompanyData.signed_date) {
			Swal.fire("Error", "Signed date is required", "error");
			return;
		}
		if (!addCompanyData.expiration_date) {
			Swal.fire("Error", "Expiration date is required", "error");
			return;
		}

		try {
			setLoading(true);
			const formData = new FormData();
			formData.append("company_name", addCompanyData.company_name);
			formData.append("contact_email", addCompanyData.contact_email);
			formData.append("industry_id", addCompanyData.industry_id);
			formData.append("moa_file", addCompanyData.moa_file);
			formData.append("signed_date", addCompanyData.signed_date);
			formData.append("expiration_date", addCompanyData.expiration_date);

			const response = await fetch(`${API_URL}/ojt-head/companies`, {
				method: "POST",
				headers: {
					Authorization: `Bearer ${localStorage.getItem("authToken")}`,
				},
				body: formData,
			});

			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.message || "Failed to add company");
			}

			const result = await response.json();

			// Show appropriate success message based on whether company existed
			const isUpdate = result.message.includes("eligibility updated");
			if (isUpdate) {
				Swal.fire({
					title: "Success",
					html: `<p class="text-gray-600">Company already exists and has been granted <strong>internship posting access</strong>. Their eligibility has been updated.</p>`,
					icon: "success",
				});
			} else {
				Swal.fire({
					title: "Success",
					html: `<p class="text-gray-600">Company account created successfully with <strong>internship posting eligibility</strong>. Login credentials have been sent to their email. The company can now complete their profile.</p>`,
					icon: "success",
				});
			}

			setShowAddModal(false);
			// Reset form
			setAddCompanyData({
				company_name: "",
				contact_email: "",
				industry_id: "",
				moa_file: null,
				signed_date: "",
				expiration_date: "",
			});
			fetchEmployers();
		} catch (error: any) {
			Swal.fire("Error", error.message || "Failed to add company", "error");
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
				<h2 className="text-2xl poppins-semibold text-gray-800">
					Company Management
				</h2>
				<div className="flex gap-2">
					<button
						onClick={fetchEmployers}
						disabled={loading}
						className="px-4 py-2 bg-blue-500 text-white rounded-xs poppins-medium hover:bg-blue-600 cursor-pointer flex items-center gap-2 disabled:opacity-50">
						<FaSync className={loading ? "animate-spin" : ""} />
						Refresh
					</button>
					<button
						onClick={() => setShowAddModal(true)}
						className="px-4 py-2 bg-green-500 text-white rounded-xs poppins-medium hover:bg-green-600 cursor-pointer flex items-center gap-2">
						<FaPlus />
						Add Company
					</button>
				</div>
			</div>{" "}
			{/* Search and Filters */}
			<div className="bg-white border border-gray-200 rounded-xs p-4 shadow-sm">
				<div className="grid grid-cols-1 md:grid-cols-4 gap-4">
					{/* Search */}
					<div className="md:col-span-2">
						<div className="relative">
							<FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
							<input
								type="text"
								placeholder="Search by company name, contact person, or email..."
								value={searchTerm}
								onChange={(e) => setSearchTerm(e.target.value)}
								className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xs poppins-regular text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
							/>
						</div>
					</div>

					{/* Status Filter */}
					<div>
						<select
							value={statusFilter}
							onChange={(e) => setStatusFilter(e.target.value)}
							className="w-full px-3 py-2 border border-gray-300 rounded-xs poppins-regular text-sm focus:outline-none focus:ring-2 focus:ring-green-500 cursor-pointer">
							<option value="">All Status</option>
							<option value="enabled">Published</option>
							<option value="disabled">Archived</option>
						</select>
					</div>

					{/* Industry Filter */}
					<div>
						<select
							value={industryFilter}
							onChange={(e) => setIndustryFilter(e.target.value)}
							className="w-full px-3 py-2 border border-gray-300 rounded-xs poppins-regular text-sm focus:outline-none focus:ring-2 focus:ring-green-500 cursor-pointer">
							<option value="">All Industries</option>
							{industries.map((ind) => (
								<option key={ind.industry_id} value={ind.industry_id}>
									{ind.industry_name}
								</option>
							))}
						</select>
					</div>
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
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">
									Company
								</th>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">
									Industry
								</th>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">
									Contact Email
								</th>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">
									MOA Status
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
							) : employers.length === 0 ? (
								<tr>
									<td
										colSpan={6}
										className="p-8 text-center text-gray-500 poppins-regular">
										No companies found
									</td>
								</tr>
							) : (
								employers.map((emp) => (
									<tr key={emp.employer_id} className="hover:bg-gray-50">
										<td className="px-4 py-3 poppins-regular text-gray-800">
											{emp.company_name}
										</td>
										<td className="px-4 py-3 poppins-regular text-gray-600">
											{emp.industry?.industry_name || "N/A"}
										</td>
										<td className="px-4 py-3 poppins-regular text-gray-600">
											{emp.contact_email || "N/A"}
										</td>
										<td className="px-4 py-3">
											{emp.moa ? (
												<span
													className={`px-3 py-1 rounded-xs text-xs poppins-medium ${
														emp.moa.status === "active"
															? "bg-green-100 text-green-700"
															: "bg-yellow-100 text-yellow-700"
													}`}>
													{emp.moa.status === "active" ? "Active" : "Expired"}
												</span>
											) : (
												<span className="px-3 py-1 rounded-xs text-xs poppins-medium bg-gray-100 text-gray-700">
													No MOA
												</span>
											)}
										</td>
										<td className="px-4 py-3">
											<span
												className={`px-3 py-1 rounded-xs text-xs poppins-medium ${
													emp.status === "enabled"
														? "bg-green-100 text-green-700"
														: "bg-red-100 text-red-700"
												}`}>
												{emp.status === "enabled" ? "Published" : "Archived"}
											</span>
										</td>
										<td className="px-4 py-3 text-center">
											<div className="flex items-center justify-center gap-2">
												<button
													onClick={() => handleView(emp)}
													className="p-2 bg-blue-500 text-white rounded-xs hover:bg-blue-600 transition cursor-pointer"
													title="View Details">
													<AiOutlineEye size={16} />
												</button>
												<button
													onClick={() => handleRenewMOA(emp)}
													className="p-2 bg-purple-500 text-white rounded-xs hover:bg-purple-600 transition cursor-pointer"
													title="Renew MOA">
													<FaFileContract size={16} />
												</button>
												<button
													onClick={() => handleToggleStatus(emp)}
													className={`p-2 text-white rounded-xs transition cursor-pointer ${
														emp.status === "enabled"
															? "bg-red-500 hover:bg-red-600"
															: "bg-green-500 hover:bg-green-600"
													}`}
													title={
														emp.status === "enabled" ? "Disable" : "Enable"
													}>
													{emp.status === "enabled" ? (
														<FaBan size={16} />
													) : (
														<FaCheckCircle size={16} />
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
			{!loading &&
				employers.length > 0 &&
				pagination &&
				pagination.totalPages > 0 && (
					<div className="bg-gray-50 border border-gray-200 rounded-xs p-4 flex flex-wrap justify-between items-center gap-4">
						<div className="flex items-center gap-4">
							<span className="text-sm poppins-regular text-gray-600">
								Showing {(pagination.page - 1) * pagination.limit + 1} to{" "}
								{Math.min(pagination.page * pagination.limit, pagination.total)}{" "}
								of {pagination.total} entries
							</span>
							<div className="flex items-center gap-2">
								<span className="text-sm poppins-regular text-gray-600">
									Per page:
								</span>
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
									<option value="50">50</option>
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
								onClick={() => setCurrentPage(Math.max(currentPage - 1, 1))}
								disabled={currentPage === 1}
								className={`p-2 rounded-xs cursor-pointer ${
									currentPage === 1
										? "bg-gray-200 text-gray-400 cursor-not-allowed"
										: "bg-white border border-gray-300 text-gray-700 hover:bg-gray-100"
								}`}>
								<FaChevronLeft size={12} />
							</button>
							<div className="flex items-center gap-1">
								{Array.from(
									{ length: Math.min(5, pagination.totalPages) },
									(_, i) => {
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
									}
								)}
							</div>
							<button
								onClick={() =>
									setCurrentPage(
										Math.min(currentPage + 1, pagination.totalPages)
									)
								}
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
			{/* View Details Modal */}
			{showViewModal && selectedEmployer && (
				<div className="fixed inset-0 flex items-center justify-center z-50 p-4">
					<div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
						<div className="bg-green-500 text-white px-6 py-4 flex justify-between items-center rounded-t-lg flex-shrink-0">
							<h3 className="text-xl poppins-semibold">Company Details</h3>
							<button
								onClick={() => setShowViewModal(false)}
								className="text-white hover:text-gray-200 text-2xl leading-none">
								&times;
							</button>
						</div>
						<div className="p-6 space-y-6 overflow-y-auto flex-1">
							{/* Company Info */}
							<div>
								<h4 className="text-lg poppins-semibold text-gray-800 mb-3 flex items-center gap-2">
									<FaBuilding className="text-green-500" />
									Company Information
								</h4>
								<div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-xs">
									<div>
										<p className="text-xs poppins-medium text-gray-500 uppercase">
											Company Name
										</p>
										<p className="text-sm poppins-regular text-gray-800">
											{selectedEmployer.company_name}
										</p>
									</div>
									<div>
										<p className="text-xs poppins-medium text-gray-500 uppercase">
											Industry
										</p>
										<p className="text-sm poppins-regular text-gray-800">
											{selectedEmployer.industry?.industry_name || "N/A"}
										</p>
									</div>
									<div>
										<p className="text-xs poppins-medium text-gray-500 uppercase">
											Contact Person
										</p>
										<p className="text-sm poppins-regular text-gray-800">
											{selectedEmployer.contact_person || "N/A"}
										</p>
									</div>
									<div>
										<p className="text-xs poppins-medium text-gray-500 uppercase">
											Status
										</p>
										<span
											className={`inline-block px-3 py-1 rounded-xs text-xs poppins-medium ${
												selectedEmployer.status === "enabled"
													? "bg-green-100 text-green-700"
													: "bg-red-100 text-red-700"
											}`}>
											{selectedEmployer.status === "enabled"
												? "Published"
												: "Archived"}
										</span>
									</div>
								</div>
							</div>

							{/* Contact Info */}
							<div>
								<h4 className="text-lg poppins-semibold text-gray-800 mb-3 flex items-center gap-2">
									<FaEnvelope className="text-green-500" />
									Contact Information
								</h4>
								<div className="grid grid-cols-1 gap-4 bg-gray-50 p-4 rounded-xs">
									<div>
										<p className="text-xs poppins-medium text-gray-500 uppercase">
											Email
										</p>
										<p className="text-sm poppins-regular text-gray-800">
											{selectedEmployer.contact_email || "N/A"}
										</p>
									</div>
									<div>
										<p className="text-xs poppins-medium text-gray-500 uppercase">
											Phone
										</p>
										<p className="text-sm poppins-regular text-gray-800">
											{selectedEmployer.contact_phone || "N/A"}
										</p>
									</div>
								</div>
							</div>

							{/* MOA Info */}
							{selectedEmployer.moa && (
								<div>
									<h4 className="text-lg poppins-semibold text-gray-800 mb-3 flex items-center gap-2">
										<FaFileContract className="text-green-500" />
										MOA Information
									</h4>
									<div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-xs">
										<div>
											<p className="text-xs poppins-medium text-gray-500 uppercase">
												Signed Date
											</p>
											<p className="text-sm poppins-regular text-gray-800">
												{new Date(
													selectedEmployer.moa.signed_date
												).toLocaleDateString()}
											</p>
										</div>
										<div>
											<p className="text-xs poppins-medium text-gray-500 uppercase">
												Expiration Date
											</p>
											<p className="text-sm poppins-regular text-gray-800">
												{new Date(
													selectedEmployer.moa.expiration_date
												).toLocaleDateString()}
											</p>
										</div>
										<div className="md:col-span-2">
											<p className="text-xs poppins-medium text-gray-500 uppercase mb-2">
												MOA Document
											</p>
											<a
												href={selectedEmployer.moa.document_url}
												target="_blank"
												rel="noopener noreferrer"
												className="inline-block px-4 py-2 bg-blue-500 text-white text-sm rounded-xs poppins-medium hover:bg-blue-600 cursor-pointer">
												View MOA Document
											</a>
										</div>
									</div>
								</div>
							)}
						</div>
					</div>
				</div>
			)}
			{/* Renew MOA Modal */}
			{showRenewModal && selectedEmployer && (
				<div className="fixed inset-0 flex items-center justify-center z-50 p-4">
					<div className="bg-white rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col">
						<div className="bg-purple-500 text-white px-6 py-4 flex justify-between items-center rounded-t-lg flex-shrink-0">
							<h3 className="text-xl poppins-semibold">
								Renew MOA - {selectedEmployer.company_name}
							</h3>
							<button
								onClick={() => setShowRenewModal(false)}
								className="text-white hover:text-gray-200 text-2xl leading-none">
								&times;
							</button>
						</div>
						<form
							id="renewMoaForm"
							onSubmit={submitRenewMOA}
							className="p-6 space-y-4 overflow-y-auto flex-1">
							<div>
								<label className="block text-sm poppins-medium text-gray-700 mb-2">
									Upload New MOA Document (PDF){" "}
									<span className="text-red-500">*</span>
								</label>
								<input
									type="file"
									accept="application/pdf"
									onChange={(e) => setMoaFile(e.target.files?.[0] || null)}
									required
									className="w-full px-3 py-2 border border-gray-300 rounded-xs text-sm poppins-regular focus:outline-none focus:ring-2 focus:ring-purple-500"
								/>
							</div>
							<div>
								<label className="block text-sm poppins-medium text-gray-700 mb-2">
									Signed Date <span className="text-red-500">*</span>
								</label>
								<input
									type="date"
									value={renewData.signed_date}
									onChange={(e) =>
										setRenewData({ ...renewData, signed_date: e.target.value })
									}
									required
									className="w-full px-3 py-2 border border-gray-300 rounded-xs text-sm poppins-regular focus:outline-none focus:ring-2 focus:ring-purple-500"
								/>
							</div>
							<div>
								<label className="block text-sm poppins-medium text-gray-700 mb-2">
									Expiration Date <span className="text-red-500">*</span>
								</label>
								<input
									type="date"
									value={renewData.expiration_date}
									onChange={(e) =>
										setRenewData({
											...renewData,
											expiration_date: e.target.value,
										})
									}
									required
									className="w-full px-3 py-2 border border-gray-300 rounded-xs text-sm poppins-regular focus:outline-none focus:ring-2 focus:ring-purple-500"
								/>
							</div>
						</form>
						<div className="flex justify-end gap-3 px-6 py-4 border-t flex-shrink-0 bg-gray-50">
							<button
								type="button"
								onClick={() => setShowRenewModal(false)}
								className="px-4 py-2 bg-gray-300 text-gray-700 rounded-xs poppins-medium hover:bg-gray-400 cursor-pointer">
								Cancel
							</button>
							<button
								type="submit"
								form="renewMoaForm"
								disabled={loading}
								className="px-4 py-2 bg-purple-500 text-white rounded-xs poppins-medium hover:bg-purple-600 cursor-pointer disabled:opacity-50">
								{loading ? "Renewing..." : "Renew MOA"}
							</button>
						</div>
					</div>
				</div>
			)}
			{/* Add Company Modal */}
			{showAddModal && (
				<div className="fixed inset-0 flex items-center justify-center z-50 p-4">
					<div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
						<div className="bg-green-500 text-white px-6 py-4 flex justify-between items-center rounded-t-lg flex-shrink-0">
							<h3 className="text-xl poppins-semibold">Add New Company</h3>
							<button
								onClick={() => setShowAddModal(false)}
								className="text-white hover:text-gray-200 text-2xl leading-none">
								&times;
							</button>
						</div>
						<form
							id="addCompanyForm"
							onSubmit={handleAddCompany}
							className="p-6 space-y-6 overflow-y-auto flex-1">
							{/* Info Notice */}
							<div className="bg-blue-50 border border-blue-200 rounded-xs p-4">
								<p className="text-sm poppins-regular text-blue-800">
									<strong>Note:</strong> Only essential account information is
									required. The company will complete their profile details
									(address, contact info, working hours, etc.) after logging in.
								</p>
							</div>

							{/* Basic Company Information */}
							<div>
								<h4 className="text-lg poppins-semibold text-gray-800 mb-3 flex items-center gap-2">
									<FaBuilding className="text-green-500" />
									Company Account Information
								</h4>
								<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
									<div>
										<label className="block text-sm poppins-medium text-gray-700 mb-2">
											Company Name <span className="text-red-500">*</span>
										</label>
										<input
											type="text"
											value={addCompanyData.company_name}
											onChange={(e) =>
												setAddCompanyData({
													...addCompanyData,
													company_name: e.target.value,
												})
											}
											required
											placeholder="Enter company name"
											className="w-full px-3 py-2 border border-gray-300 rounded-xs text-sm poppins-regular focus:outline-none focus:ring-2 focus:ring-green-500"
										/>
									</div>
									<div>
										<label className="block text-sm poppins-medium text-gray-700 mb-2">
											Contact Email <span className="text-red-500">*</span>
										</label>
										<input
											type="email"
											value={addCompanyData.contact_email}
											onChange={(e) =>
												setAddCompanyData({
													...addCompanyData,
													contact_email: e.target.value,
												})
											}
											required
											placeholder="company@example.com"
											className="w-full px-3 py-2 border border-gray-300 rounded-xs text-sm poppins-regular focus:outline-none focus:ring-2 focus:ring-green-500"
										/>
										<p className="text-xs text-gray-500 mt-1">
											Login credentials will be sent to this email
										</p>
									</div>
									<div className="md:col-span-2">
										<label className="block text-sm poppins-medium text-gray-700 mb-2">
											Industry <span className="text-red-500">*</span>
										</label>
										<select
											value={addCompanyData.industry_id}
											onChange={(e) =>
												setAddCompanyData({
													...addCompanyData,
													industry_id: e.target.value,
												})
											}
											required
											className="w-full px-3 py-2 border border-gray-300 rounded-xs text-sm poppins-regular focus:outline-none focus:ring-2 focus:ring-green-500 cursor-pointer">
											<option value="">Select Industry</option>
											{industries.map((ind) => (
												<option key={ind.industry_id} value={ind.industry_id}>
													{ind.industry_name}
												</option>
											))}
										</select>
									</div>
								</div>
							</div>

							{/* MOA Information */}
							<div>
								<h4 className="text-lg poppins-semibold text-gray-800 mb-3 flex items-center gap-2">
									<FaFileContract className="text-green-500" />
									MOA Information
								</h4>
								<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
									<div className="md:col-span-2">
										<label className="block text-sm poppins-medium text-gray-700 mb-2">
											MOA File <span className="text-red-500">*</span>
										</label>
										<input
											type="file"
											accept=".pdf,.doc,.docx"
											onChange={(e) =>
												setAddCompanyData({
													...addCompanyData,
													moa_file: e.target.files?.[0] || null,
												})
											}
											required
											className="w-full px-3 py-2 border border-gray-300 rounded-xs text-sm poppins-regular focus:outline-none focus:ring-2 focus:ring-green-500"
										/>
									</div>
									<div>
										<label className="block text-sm poppins-medium text-gray-700 mb-2">
											Signed Date <span className="text-red-500">*</span>
										</label>
										<input
											type="date"
											value={addCompanyData.signed_date}
											onChange={(e) =>
												setAddCompanyData({
													...addCompanyData,
													signed_date: e.target.value,
												})
											}
											required
											className="w-full px-3 py-2 border border-gray-300 rounded-xs text-sm poppins-regular focus:outline-none focus:ring-2 focus:ring-green-500"
										/>
									</div>
									<div>
										<label className="block text-sm poppins-medium text-gray-700 mb-2">
											Expiration Date <span className="text-red-500">*</span>
										</label>
										<input
											type="date"
											value={addCompanyData.expiration_date}
											onChange={(e) =>
												setAddCompanyData({
													...addCompanyData,
													expiration_date: e.target.value,
												})
											}
											required
											className="w-full px-3 py-2 border border-gray-300 rounded-xs text-sm poppins-regular focus:outline-none focus:ring-2 focus:ring-green-500"
										/>
									</div>
								</div>
							</div>
						</form>
						<div className="flex justify-end gap-3 px-6 py-4 border-t flex-shrink-0 bg-gray-50">
							<button
								type="button"
								onClick={() => setShowAddModal(false)}
								className="px-4 py-2 bg-gray-300 text-gray-700 rounded-xs poppins-medium hover:bg-gray-400 cursor-pointer">
								Cancel
							</button>
							<button
								type="submit"
								form="addCompanyForm"
								disabled={loading}
								className="px-4 py-2 bg-green-500 text-white rounded-xs poppins-medium hover:bg-green-600 cursor-pointer disabled:opacity-50">
								{loading ? "Adding..." : "Add Company"}
							</button>
						</div>
					</div>
				</div>
			)}
		</div>
	);
};

export default EmployerTabs;
