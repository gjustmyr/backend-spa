import { useState, useEffect, useMemo } from "react";
import Modal from "../modal/Modal";
import Swal from "sweetalert2";
import {
	createOJTRequirement,
	getOJTRequirements,
	toggleOJTRequirementStatus,
	updateOJTRequirement,
} from "../../../services/ojt-requirement.service";
import { FaChevronLeft, FaChevronRight, FaSearch } from "react-icons/fa";

const OJTRequirementsTab = () => {
	const [requirements, setRequirements] = useState<any[]>([]);
	const [loading, setLoading] = useState(true);
	const [showModal, setShowModal] = useState(false);
	const [editingRequirement, setEditingRequirement] = useState<any>(null);
	const [formData, setFormData] = useState<any>({
		requirement_name: "",
		type: "pre-ojt",
		file: null,
	});
	const [searchTerm, setSearchTerm] = useState("");
	const [filterType, setFilterType] = useState("all");
	const [currentPage, setCurrentPage] = useState(1);
	const [itemsPerPage, setItemsPerPage] = useState(10);

	const fetchRequirements = async () => {
		setLoading(true);
		try {
			const data = await getOJTRequirements();
			setRequirements(data);
		} catch (err) {
			console.error(err);
			Swal.fire({
				icon: "error",
				title: "Error",
				text: "Failed to fetch requirements",
			});
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		fetchRequirements();
	}, []);

	// Filter by search + type
	const filteredRequirements = useMemo(() => {
		return requirements.filter((req) => {
			const matchesSearch = req.requirement_name
				.toLowerCase()
				.includes(searchTerm.toLowerCase());
			const matchesType = filterType === "all" || req.type === filterType;
			return matchesSearch && matchesType;
		});
	}, [requirements, searchTerm, filterType]);

	// Pagination calculations
	const totalPages = Math.ceil(filteredRequirements.length / itemsPerPage);
	const paginatedRequirements = useMemo(() => {
		const start = (currentPage - 1) * itemsPerPage;
		return filteredRequirements.slice(start, start + itemsPerPage);
	}, [filteredRequirements, currentPage, itemsPerPage]);

	useEffect(() => {
		setCurrentPage(1);
	}, [searchTerm, filterType]);

	const handleSubmit = async (e: any) => {
		e.preventDefault();
		try {
			const payload = new FormData();
			payload.append("requirement_name", formData.requirement_name);
			payload.append("type", formData.type);
			if (formData.file) payload.append("file", formData.file);

			if (editingRequirement) {
				await updateOJTRequirement(
					editingRequirement.ojt_requirement_id,
					payload
				);
				Swal.fire({
					icon: "success",
					title: "Updated!",
					text: "Requirement updated successfully",
					timer: 2000,
					showConfirmButton: false,
				});
			} else {
				await createOJTRequirement(payload);
				Swal.fire({
					icon: "success",
					title: "Added!",
					text: "Requirement added successfully",
					timer: 2000,
					showConfirmButton: false,
				});
			}

			setShowModal(false);
			setEditingRequirement(null);
			setFormData({ requirement_name: "", type: "pre-ojt", file: null });
			fetchRequirements();
		} catch (err) {
			console.error(err);
			Swal.fire({
				icon: "error",
				title: "Error",
				text: "Something went wrong, please try again",
			});
		}
	};

	const handleEdit = (req: any) => {
		setEditingRequirement(req);
		setFormData({
			requirement_name: req.requirement_name,
			type: req.type,
			file: null,
		});
		setShowModal(true);
	};

	const handleToggleStatus = async (req: any) => {
		try {
			const result = await Swal.fire({
				title: "Are you sure?",
				text: `Do you want to ${
					req.status === "active" ? "deactivate" : "activate"
				} this requirement?`,
				icon: "warning",
				showCancelButton: true,
				confirmButtonText: "Yes",
				cancelButtonText: "Cancel",
			});

			if (!result.isConfirmed) return;

			await toggleOJTRequirementStatus(req.ojt_requirement_id);

			Swal.fire({
				icon: "success",
				title: "Success",
				text: `Requirement status updated successfully`,
				timer: 1500,
				showConfirmButton: false,
			});

			fetchRequirements();
		} catch (err) {
			console.error(err);
			Swal.fire({
				icon: "error",
				title: "Error",
				text: "Failed to change status",
			});
		}
	};

	return (
		<div className="space-y-6">
			<div className="flex justify-between items-center">
				<h2 className="text-2xl poppins-semibold text-gray-800">OJT Requirements</h2>
				<button
					className="px-4 py-2 bg-green-500 text-white rounded-xs hover:bg-green-600 poppins-medium cursor-pointer"
					onClick={() => setShowModal(true)}>
					Add Requirement
				</button>
			</div>

			{/* Search and Filters */}
			<div className="bg-gray-50 border border-gray-200 rounded-xs p-4 space-y-3">
				<div className="flex flex-col md:flex-row md:items-center gap-3">
					<div className="relative flex-1 max-w-md">
						<FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
						<input
							type="text"
							placeholder="Search by requirement name..."
							className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xs focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular bg-white"
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
						/>
					</div>
					<select
						className="border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular cursor-pointer bg-white"
						value={filterType}
						onChange={(e) => setFilterType(e.target.value)}>
						<option value="all">All Types</option>
						<option value="pre-ojt">Pre-OJT</option>
						<option value="post-ojt">Post-OJT</option>
					</select>
				</div>
			</div>

			{/* Table */}
			<div className="bg-white border border-gray-200 rounded-xs overflow-hidden shadow-sm">
				<div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
					<h4 className="poppins-semibold text-gray-700">OJT Requirements</h4>
				</div>
				<div className="overflow-x-auto">
					<table className="w-full">
						<thead className="bg-gray-50">
							<tr>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Requirement</th>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Type</th>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Status</th>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Document</th>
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
							) : filteredRequirements.length === 0 ? (
								<tr>
									<td colSpan={5} className="p-8 text-center text-gray-500 poppins-regular">No requirements found</td>
								</tr>
							) : (
								paginatedRequirements.map((req: any) => (
									<tr key={req.ojt_requirement_id} className="hover:bg-gray-50">
										<td className="px-4 py-3 poppins-regular text-gray-800">{req.requirement_name}</td>
										<td className="px-4 py-3 poppins-regular text-gray-600">
											{req.type === "pre-ojt" ? "Pre-OJT" : "Post-OJT"}
										</td>
										<td className="px-4 py-3">
											<span
												className={`px-3 py-1 rounded-xs text-xs poppins-medium ${
													req.status === "active"
														? "bg-green-100 text-green-700"
														: req.status === "expired"
														? "bg-yellow-100 text-yellow-700"
														: "bg-red-100 text-red-700"
												}`}>
												{req.status}
											</span>
										</td>
										<td className="px-4 py-3 poppins-regular text-gray-600">
											<a
												href={req.document_url}
												target="_blank"
												rel="noreferrer"
												className="text-blue-600 hover:underline">
												View PDF
											</a>
										</td>
										<td className="px-4 py-3 text-center">
											<div className="flex items-center justify-center gap-2">
												<button
													className="px-3 py-1 bg-yellow-400 text-white text-sm rounded-xs hover:bg-yellow-500 poppins-medium cursor-pointer"
													onClick={() => handleEdit(req)}>
													Edit
												</button>
												<button
													className={`px-3 py-1 text-sm rounded-xs text-white poppins-medium cursor-pointer ${
														req.status === "active"
															? "bg-red-500 hover:bg-red-600"
															: "bg-green-500 hover:bg-green-600"
													}`}
													onClick={() => handleToggleStatus(req)}>
													Toggle Status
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
			{!loading && filteredRequirements.length > 0 && totalPages > 0 && (
				<div className="bg-gray-50 border border-gray-200 rounded-xs p-4 flex flex-wrap justify-between items-center gap-4">
					<div className="flex items-center gap-4">
						<span className="text-sm poppins-regular text-gray-600">
							Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, filteredRequirements.length)} of{" "}
							{filteredRequirements.length} entries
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

			{/* Modal */}
			{showModal && (
				<Modal onClose={() => setShowModal(false)}>
					<h3 className="text-lg poppins-semibold mb-4">
						{editingRequirement ? "Edit Requirement" : "Add Requirement"}
					</h3>
					<form onSubmit={handleSubmit} className="space-y-3">
						<input
							type="text"
							placeholder="Requirement Name"
							className="w-full p-2 border rounded"
							value={formData.requirement_name}
							onChange={(e) =>
								setFormData({ ...formData, requirement_name: e.target.value })
							}
							required
						/>
						<select
							className="w-full p-2 border rounded"
							value={formData.type}
							onChange={(e) =>
								setFormData({ ...formData, type: e.target.value })
							}>
							<option value="pre-ojt">Pre-OJT</option>
							<option value="post-ojt">Post-OJT</option>
						</select>
						<input
							type="file"
							accept="application/pdf"
							className="w-full"
							onChange={(e) =>
								setFormData({ ...formData, file: e.target.files?.[0] })
							}
						/>
						<div className="flex justify-end space-x-2">
							<button
								type="button"
								className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400"
								onClick={() => setShowModal(false)}>
								Cancel
							</button>
							<button
								type="submit"
								className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-green-500">
								{editingRequirement ? "Update" : "Add"}
							</button>
						</div>
					</form>
				</Modal>
			)}
		</div>
	);
};

export default OJTRequirementsTab;
