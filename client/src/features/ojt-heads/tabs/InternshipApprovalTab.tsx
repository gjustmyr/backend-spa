import { useState, useEffect, useMemo } from "react";
import Swal from "sweetalert2";
import { getAllForApproval, updateApprovalStatus } from "../../../services/internship.service";
import Sidebar from "../../../components/Sidebar";
import { FiCheck, FiX, FiRefreshCw } from "react-icons/fi";
import { MdBusiness } from "react-icons/md";
import { FaChevronLeft, FaChevronRight, FaSearch } from "react-icons/fa";

interface Internship {
	internship_id: number;
	title: string;
	description: string;
	approval_status: "pending" | "approved" | "rejected";
	is_hiring: boolean;
	status: string;
	createdAt: string;
	employer: {
		employer_id: number;
		company_name: string;
		contact_person: string;
		contact_email: string;
		contact_phone: string;
		company_overview: string;
		user: {
			email: string;
			profile_picture: string | null;
		};
	};
}

const InternshipApprovalTab = () => {
	const [loading, setLoading] = useState(true);
	const [internships, setInternships] = useState<Internship[]>([]);
	const [filterStatus, setFilterStatus] = useState<string>("all");
	const [showCompanySidebar, setShowCompanySidebar] = useState(false);
	const [selectedCompany, setSelectedCompany] = useState<Internship["employer"] | null>(null);
	const [currentPage, setCurrentPage] = useState(1);
	const [itemsPerPage, setItemsPerPage] = useState(10);

	const fetchInternships = async () => {
		setLoading(true);
		try {
			const data = await getAllForApproval();
			setInternships(data);
		} catch (err: any) {
			console.error(err);
			Swal.fire({
				icon: "error",
				title: "Error",
				text: err.message || "Failed to load internships",
			});
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		fetchInternships();
	}, []);

	const handleApproval = async (internshipId: number, status: "approved" | "rejected" | "pending") => {
		try {
			await updateApprovalStatus(internshipId, status);
			Swal.fire({
				icon: "success",
				title: "Success",
				text: `Internship status updated to ${status} successfully`,
				timer: 2000,
				showConfirmButton: false,
			});
			fetchInternships();
		} catch (err: any) {
			console.error(err);
			Swal.fire({
				icon: "error",
				title: "Error",
				text: err.message || "Failed to update approval status",
			});
		}
	};

	const handleViewCompany = (internship: Internship) => {
		if (internship.employer) {
			setSelectedCompany(internship.employer);
			setShowCompanySidebar(true);
		}
	};

	const getStatusBadge = (status: string) => {
		const statusColors: Record<string, string> = {
			pending: "bg-yellow-100 text-yellow-800",
			approved: "bg-green-100 text-green-800",
			rejected: "bg-red-100 text-red-800",
		};

		return (
			<span
				className={`px-3 py-1 rounded-xs text-xs poppins-medium ${
					statusColors[status] || "bg-gray-100 text-gray-800"
				}`}>
				{status.charAt(0).toUpperCase() + status.slice(1)}
			</span>
		);
	};

	const filteredInternships = useMemo(() => {
		return internships.filter((internship) => {
			if (filterStatus === "all") return true;
			return internship.approval_status === filterStatus;
		});
	}, [internships, filterStatus]);

	// Pagination calculations
	const totalPages = Math.ceil(filteredInternships.length / itemsPerPage);
	const paginatedInternships = useMemo(() => {
		const start = (currentPage - 1) * itemsPerPage;
		return filteredInternships.slice(start, start + itemsPerPage);
	}, [filteredInternships, currentPage, itemsPerPage]);

	useEffect(() => {
		setCurrentPage(1);
	}, [filterStatus]);

	if (loading) {
		return (
			<div className="flex justify-center items-center py-20">
				<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500"></div>
			</div>
		);
	}

	return (
		<div className="space-y-6">
			<div className="flex justify-between items-center">
				<h2 className="text-2xl poppins-semibold text-gray-800">Internship Approvals</h2>
				<select
					value={filterStatus}
					onChange={(e) => setFilterStatus(e.target.value)}
					className="border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular cursor-pointer bg-white">
					<option value="all">All Statuses</option>
					<option value="pending">Pending</option>
					<option value="approved">Approved</option>
					<option value="rejected">Rejected</option>
				</select>
			</div>

			{/* Table */}
			<div className="bg-white border border-gray-200 rounded-xs overflow-hidden shadow-sm">
				<div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
					<h4 className="poppins-semibold text-gray-700">Internships</h4>
				</div>
				<div className="overflow-x-auto">
					<table className="w-full">
						<thead className="bg-gray-50">
							<tr>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Title</th>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Company</th>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Status</th>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Hiring</th>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Posted</th>
								<th className="px-4 py-3 text-center text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Actions</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-gray-200">
							{filteredInternships.length === 0 ? (
								<tr>
									<td colSpan={6} className="p-8 text-center text-gray-500 poppins-regular">No internships found</td>
								</tr>
							) : (
								paginatedInternships.map((internship) => (
									<tr key={internship.internship_id} className="hover:bg-gray-50">
										<td className="px-4 py-3">
											<div className="poppins-regular text-gray-800 font-medium">{internship.title}</div>
											<div
												className="text-sm text-gray-500 mt-1 line-clamp-2"
												style={{ maxHeight: "60px", overflow: "hidden" }}
												dangerouslySetInnerHTML={{
													__html: internship.description || "",
												}}
											/>
										</td>
										<td className="px-4 py-3">
											<div className="poppins-regular text-gray-800 font-medium">
												{internship.employer?.company_name || "N/A"}
											</div>
											<div className="text-sm text-gray-500">
												{internship.employer?.contact_person || ""}
											</div>
											<div className="text-sm text-gray-500">
												{internship.employer?.contact_email || ""}
											</div>
										</td>
										<td className="px-4 py-3">{getStatusBadge(internship.approval_status)}</td>
										<td className="px-4 py-3">
											<span
												className={`px-3 py-1 rounded-xs text-xs poppins-medium ${
													internship.is_hiring
														? "bg-blue-100 text-blue-700"
														: "bg-gray-100 text-gray-700"
												}`}>
												{internship.is_hiring ? "Yes" : "No"}
											</span>
										</td>
										<td className="px-4 py-3 poppins-regular text-gray-600">
											{new Date(internship.createdAt).toLocaleDateString()}
										</td>
										<td className="px-4 py-3 text-center">
											<div className="flex items-center justify-center gap-1">
												<button
													onClick={() => handleViewCompany(internship)}
													className="p-2 bg-purple-500 text-white rounded-xs hover:bg-purple-600 transition-colors cursor-pointer"
													title="View Company">
													<MdBusiness size={18} />
												</button>
												{internship.approval_status === "pending" && (
													<>
														<button
															onClick={() => handleApproval(internship.internship_id, "approved")}
															className="p-2 bg-green-500 text-white rounded-xs hover:bg-green-600 transition-colors cursor-pointer"
															title="Approve">
															<FiCheck size={18} />
														</button>
														<button
															onClick={() => handleApproval(internship.internship_id, "rejected")}
															className="p-2 bg-red-500 text-white rounded-xs hover:bg-red-600 transition-colors cursor-pointer"
															title="Reject">
															<FiX size={18} />
														</button>
													</>
												)}
												{(internship.approval_status === "approved" ||
													internship.approval_status === "rejected") && (
													<button
														onClick={() => handleApproval(internship.internship_id, "pending")}
														className="p-2 bg-gray-500 text-white rounded-xs hover:bg-gray-600 transition-colors cursor-pointer"
														title="Reset to Pending">
														<FiRefreshCw size={18} />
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
			{!loading && filteredInternships.length > 0 && totalPages > 0 && (
				<div className="bg-gray-50 border border-gray-200 rounded-xs p-4 flex flex-wrap justify-between items-center gap-4">
					<div className="flex items-center gap-4">
						<span className="text-sm poppins-regular text-gray-600">
							Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, filteredInternships.length)} of{" "}
							{filteredInternships.length} entries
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
							{Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
								let pageNum;
								if (totalPages <= 5) {
									pageNum = i + 1;
								} else if (currentPage <= 3) {
									pageNum = i + 1;
								} else if (currentPage >= totalPages - 2) {
									pageNum = totalPages - 4 + i;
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
							onClick={() => setCurrentPage(Math.min(currentPage + 1, totalPages))}
							disabled={currentPage === totalPages}
							className={`p-2 rounded-xs cursor-pointer ${
								currentPage === totalPages
									? "bg-gray-200 text-gray-400 cursor-not-allowed"
									: "bg-white border border-gray-300 text-gray-700 hover:bg-gray-100"
							}`}>
							<FaChevronRight size={12} />
						</button>
						<button
							onClick={() => setCurrentPage(totalPages)}
							disabled={currentPage === totalPages}
							className={`px-3 py-1 rounded-xs text-sm poppins-medium cursor-pointer ${
								currentPage === totalPages
									? "bg-gray-200 text-gray-400 cursor-not-allowed"
									: "bg-white border border-gray-300 text-gray-700 hover:bg-gray-100"
							}`}>
							Last
						</button>
					</div>
				</div>
			)}

			{/* Company Details Sidebar */}
			<Sidebar
				isOpen={showCompanySidebar}
				onClose={() => {
					setShowCompanySidebar(false);
					setSelectedCompany(null);
				}}
				title="Company Details">
				{selectedCompany && (
					<div className="space-y-6">
						{/* Company Header */}
						<div className="flex items-center gap-4 pb-4 border-b">
							<div className="w-20 h-20 rounded-full border-4 border-green-500 overflow-hidden bg-gray-200 flex items-center justify-center">
								{selectedCompany.user?.profile_picture ? (
									<img
										src={selectedCompany.user.profile_picture}
										alt="Company Logo"
										className="w-full h-full object-cover"
									/>
								) : (
									<svg
										className="w-12 h-12 text-gray-400"
										fill="none"
										stroke="currentColor"
										viewBox="0 0 24 24">
										<path
											strokeLinecap="round"
											strokeLinejoin="round"
											strokeWidth={2}
											d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
										/>
									</svg>
								)}
							</div>
							<div>
								<h3 className="text-2xl poppins-bold text-gray-800">
									{selectedCompany.company_name}
								</h3>
								<p className="text-gray-600 poppins-regular">
									{selectedCompany.user?.email || "N/A"}
								</p>
							</div>
						</div>

						{/* Company Information */}
						<div className="space-y-4">
							<div>
								<label className="text-sm font-semibold text-gray-600 block mb-1">
									Contact Person
								</label>
								<p className="text-gray-800 poppins-regular">
									{selectedCompany.contact_person || "N/A"}
								</p>
							</div>

							<div>
								<label className="text-sm font-semibold text-gray-600 block mb-1">Email</label>
								<p className="text-gray-800 poppins-regular">
									{selectedCompany.contact_email || "N/A"}
								</p>
							</div>

							<div>
								<label className="text-sm font-semibold text-gray-600 block mb-1">Phone</label>
								<p className="text-gray-800 poppins-regular">
									{selectedCompany.contact_phone || "N/A"}
								</p>
							</div>

							{selectedCompany.company_overview && (
								<div>
									<label className="text-sm font-semibold text-gray-600 block mb-1">
										Company Overview
									</label>
									<div
										className="text-gray-800 poppins-regular leading-relaxed prose max-w-none"
										dangerouslySetInnerHTML={{ __html: selectedCompany.company_overview }}
									/>
								</div>
							)}
						</div>
					</div>
				)}
			</Sidebar>
		</div>
	);
};

export default InternshipApprovalTab;

