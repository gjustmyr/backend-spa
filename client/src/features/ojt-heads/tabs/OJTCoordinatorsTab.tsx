import { useState, useEffect, useMemo } from "react";
import {
	createOJTCoordinator,
	getOJTCoordinators,
	toggleOJTCoordinatorStatus,
	updateOJTCoordinator,
} from "../../../services/ojt-coordinator.service";
import { getEnabledDepartments } from "../../../services/dropdown.service";
import Swal from "sweetalert2";
import { FaChevronLeft, FaChevronRight, FaSearch, FaUser, FaEnvelope, FaBuilding } from "react-icons/fa";

const OJTCoordinatorsTab = () => {
	const [coordinators, setCoordinators] = useState<any[]>([]);
	const [departments, setDepartments] = useState<any[]>([]);
	const [loading, setLoading] = useState(true);
	const [showModal, setShowModal] = useState(false);
	const [editingCoordinator, setEditingCoordinator] = useState<any>(null);
	const [searchTerm, setSearchTerm] = useState("");
	const [selectedDepartment, setSelectedDepartment] = useState("all");
	const [currentPage, setCurrentPage] = useState(1);
	const [itemsPerPage, setItemsPerPage] = useState(10);

	const [formData, setFormData] = useState({
		first_name: "",
		middle_name: "",
		last_name: "",
		email: "",
		department_id: "",
	});

	const fetchCoordinators = async () => {
		setLoading(true);
		try {
			const data = await getOJTCoordinators();
			setCoordinators(data);
		} catch (error) {
			console.error(error);
			Swal.fire("Error", "Failed to load coordinators.", "error");
		} finally {
			setLoading(false);
		}
	};

	const fetchDepartments = async () => {
		try {
			const data = await getEnabledDepartments();
			setDepartments(data);
		} catch (error) {
			console.error("Error loading departments:", error);
			Swal.fire("Error", "Failed to load departments.", "error");
		}
	};

	useEffect(() => {
		fetchCoordinators();
		fetchDepartments();
	}, []);

	const filteredCoordinators = useMemo(() => {
		return coordinators.filter((coord: any) => {
			const fullName = `${coord.first_name} ${coord.middle_name || ""} ${
				coord.last_name
			}`.toLowerCase();
			const matchesSearch = fullName.includes(searchTerm.toLowerCase());
			const matchesDepartment =
				selectedDepartment === "all" ||
				String(coord.department_id) === String(selectedDepartment);
			return matchesSearch && matchesDepartment;
		});
	}, [coordinators, searchTerm, selectedDepartment]);

	// Pagination calculations
	const totalPages = Math.ceil(filteredCoordinators.length / itemsPerPage);
	const paginatedCoordinators = useMemo(() => {
		const start = (currentPage - 1) * itemsPerPage;
		return filteredCoordinators.slice(start, start + itemsPerPage);
	}, [filteredCoordinators, currentPage, itemsPerPage]);

	useEffect(() => {
		setCurrentPage(1);
	}, [searchTerm, selectedDepartment]);

	const handleSubmit = async (e: any) => {
		e.preventDefault();

		try {
			if (editingCoordinator) {
				await updateOJTCoordinator(
					editingCoordinator.ojt_coordinator_id,
					formData
				);
				Swal.fire("Updated!", "Coordinator updated successfully.", "success");
			} else {
				await createOJTCoordinator(formData);
				Swal.fire("Created!", "Coordinator added successfully.", "success");
			}
			setShowModal(false);
			setEditingCoordinator(null);
			setFormData({
				first_name: "",
				middle_name: "",
				last_name: "",
				email: "",
				department_id: "",
			});
			fetchCoordinators();
		} catch (error: any) {
			console.error(error);
			Swal.fire("Error", error?.message || "Something went wrong.", "error");
		}
	};

	const handleEdit = (coordinator: any) => {
		setEditingCoordinator(coordinator);
		setFormData({
			first_name: coordinator.first_name,
			middle_name: coordinator.middle_name,
			last_name: coordinator.last_name,
			email: coordinator.user?.email || "",
			department_id: coordinator.department_id,
		});
		setShowModal(true);
	};

	const handleToggleStatus = async (coordinator: any) => {
		const action = coordinator.status === "enabled" ? "Disable" : "Enable";

		const result = await Swal.fire({
			title: `${action} Coordinator?`,
			text: `Are you sure you want to ${action.toLowerCase()} this coordinator?`,
			icon: "warning",
			showCancelButton: true,
			confirmButtonColor: "#3085d6",
			cancelButtonColor: "#d33",
			confirmButtonText: `Yes, ${action}`,
		});

		if (result.isConfirmed) {
			try {
				await toggleOJTCoordinatorStatus(coordinator.ojt_coordinator_id);
				await fetchCoordinators();
				Swal.fire(
					`${action}d!`,
					`Coordinator has been ${action.toLowerCase()}d.`,
					"success"
				);
			} catch (error) {
				console.error(error);
				Swal.fire("Error", "Failed to update status.", "error");
			}
		}
	};

	return (
		<div className="space-y-6">
			{/* Search and Filter Controls */}
			<div className="bg-gray-50 border border-gray-200 rounded-xs p-4 space-y-3">
				<div className="flex justify-between items-center gap-4">
					<div className="relative flex-1 max-w-md">
						<FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
						<input
							type="text"
							placeholder="Search OJT Coordinators..."
							className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xs focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular bg-white"
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
						/>
					</div>
					<button
						className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-xs hover:bg-green-600 poppins-medium whitespace-nowrap cursor-pointer"
						onClick={() => setShowModal(true)}>
						+ Add OJT Coordinator
					</button>
				</div>

				<div className="flex flex-wrap items-center gap-3 pt-2 border-t border-gray-200">
					<span className="text-sm poppins-medium text-gray-500">
						Filter by:
					</span>
					<select
						className="border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular cursor-pointer text-sm bg-white"
						value={selectedDepartment}
						onChange={(e) => setSelectedDepartment(e.target.value)}>
						<option value="all">All Departments</option>
						{departments.map((dept: any) => (
							<option key={dept.department_id} value={dept.department_id}>
								{dept.department_name}
							</option>
						))}
					</select>
					{selectedDepartment !== "all" && (
						<button
							onClick={() => setSelectedDepartment("all")}
							className="px-3 py-1 text-sm bg-gray-200 text-gray-700 rounded-xs hover:bg-gray-300 poppins-regular cursor-pointer">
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
							) : filteredCoordinators.length === 0 ? (
								<tr>
									<td
										colSpan={5}
										className="p-8 text-center text-gray-500 poppins-regular">
										No coordinators found
									</td>
								</tr>
							) : (
								paginatedCoordinators.map((coord: any) => (
									<tr
										key={coord.ojt_coordinator_id}
										className="hover:bg-gray-50">
										<td className="px-4 py-3 poppins-regular text-gray-800">
											{coord.first_name}{" "}
											{coord.middle_name ? `${coord.middle_name} ` : ""}
											{coord.last_name}
										</td>
										<td className="px-4 py-3 poppins-regular text-gray-600">
											{coord.user?.email || "N/A"}
										</td>
										<td className="px-4 py-3 poppins-regular text-gray-600">
											{departments.find(
												(d: any) => d.department_id === coord.department_id
											)?.department_name || "N/A"}
										</td>
										<td className="px-4 py-3">
											<span
												className={`px-3 py-1 rounded-xs text-xs poppins-medium ${
													coord.status === "enabled"
														? "bg-green-100 text-green-700"
														: "bg-red-100 text-red-700"
												}`}>
												{coord.status === "enabled" ? "Active" : "Disabled"}
											</span>
										</td>
										<td className="px-4 py-3 text-center">
											<div className="flex items-center justify-center gap-2">
												<button
													className="px-3 py-1 bg-yellow-400 text-white text-sm rounded-xs poppins-medium hover:bg-yellow-500 transition cursor-pointer"
													onClick={() => handleEdit(coord)}>
													Edit
												</button>
												<button
													className={`px-3 py-1 text-sm rounded-xs poppins-medium text-white transition cursor-pointer ${
														coord.status === "enabled"
															? "bg-red-500 hover:bg-red-600"
															: "bg-green-500 hover:bg-green-600"
													}`}
													onClick={() => handleToggleStatus(coord)}>
													{coord.status === "enabled" ? "Disable" : "Enable"}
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
			{!loading && filteredCoordinators.length > 0 && totalPages > 0 && (
				<div className="bg-gray-50 border border-gray-200 rounded-xs p-4 flex flex-wrap justify-between items-center gap-4">
					<div className="flex items-center gap-4">
						<span className="text-sm poppins-regular text-gray-600">
							Showing {(currentPage - 1) * itemsPerPage + 1} to{" "}
							{Math.min(
								currentPage * itemsPerPage,
								filteredCoordinators.length
							)}{" "}
							of {filteredCoordinators.length} entries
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
							onClick={() =>
								setCurrentPage(Math.min(currentPage + 1, totalPages))
							}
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
				<div className="fixed inset-0 flex items-center justify-center z-50 p-4">
					<div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
						<div className="bg-green-500 text-white px-6 py-4 flex justify-between items-center rounded-t-lg flex-shrink-0">
							<h3 className="text-xl poppins-semibold">
								{editingCoordinator ? "Edit Coordinator" : "Add Coordinator"}
							</h3>
							<button
								onClick={() => setShowModal(false)}
								className="text-white hover:text-gray-200 text-2xl leading-none">
								&times;
							</button>
						</div>
						<form
							id="coordinatorForm"
							onSubmit={handleSubmit}
							className="p-6 space-y-4 overflow-y-auto flex-1">
							{/* Name Fields */}
							<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
								<div>
									<label className="block text-sm poppins-medium text-gray-700 mb-2 flex items-center gap-2">
										<FaUser className="text-green-500" />
										First Name <span className="text-red-500">*</span>
									</label>
									<input
										type="text"
										placeholder="Enter first name"
										className="w-full px-3 py-2 border border-gray-300 rounded-xs text-sm poppins-regular focus:outline-none focus:ring-2 focus:ring-green-500"
										value={formData.first_name}
										onChange={(e) =>
											setFormData({ ...formData, first_name: e.target.value })
										}
										required
									/>
								</div>
								<div>
									<label className="block text-sm poppins-medium text-gray-700 mb-2">
										Middle Name
									</label>
									<input
										type="text"
										placeholder="Enter middle name"
										className="w-full px-3 py-2 border border-gray-300 rounded-xs text-sm poppins-regular focus:outline-none focus:ring-2 focus:ring-green-500"
										value={formData.middle_name}
										onChange={(e) =>
											setFormData({ ...formData, middle_name: e.target.value })
										}
									/>
								</div>
								<div>
									<label className="block text-sm poppins-medium text-gray-700 mb-2">
										Last Name <span className="text-red-500">*</span>
									</label>
									<input
										type="text"
										placeholder="Enter last name"
										className="w-full px-3 py-2 border border-gray-300 rounded-xs text-sm poppins-regular focus:outline-none focus:ring-2 focus:ring-green-500"
										value={formData.last_name}
										onChange={(e) =>
											setFormData({ ...formData, last_name: e.target.value })
										}
										required
									/>
								</div>
							</div>

							{/* Email Field (only for new coordinators) */}
							{!editingCoordinator && (
								<div>
									<label className="block text-sm poppins-medium text-gray-700 mb-2 flex items-center gap-2">
										<FaEnvelope className="text-green-500" />
										Email <span className="text-red-500">*</span>
									</label>
									<input
										type="email"
										placeholder="Enter email address"
										className="w-full px-3 py-2 border border-gray-300 rounded-xs text-sm poppins-regular focus:outline-none focus:ring-2 focus:ring-green-500"
										value={formData.email}
										onChange={(e) =>
											setFormData({ ...formData, email: e.target.value })
										}
										required
									/>
								</div>
							)}

							{/* Department Field */}
							<div>
								<label className="block text-sm poppins-medium text-gray-700 mb-2 flex items-center gap-2">
									<FaBuilding className="text-green-500" />
									Department <span className="text-red-500">*</span>
								</label>
								<select
									className="w-full px-3 py-2 border border-gray-300 rounded-xs text-sm poppins-regular focus:outline-none focus:ring-2 focus:ring-green-500"
									value={formData.department_id}
									onChange={(e) =>
										setFormData({ ...formData, department_id: e.target.value })
									}
									required>
									<option value="">Select Department</option>
									{departments.map((dept: any) => (
										<option key={dept.department_id} value={dept.department_id}>
											{dept.department_name}
										</option>
									))}
								</select>
							</div>
						</form>
						<div className="flex justify-end gap-3 px-6 py-4 border-t flex-shrink-0 bg-gray-50">
							<button
								type="button"
								onClick={() => setShowModal(false)}
								className="px-4 py-2 bg-gray-300 text-gray-700 rounded-xs poppins-medium hover:bg-gray-400 cursor-pointer">
								Cancel
							</button>
							<button
								type="submit"
								form="coordinatorForm"
								className="px-4 py-2 bg-green-500 text-white rounded-xs poppins-medium hover:bg-green-600 cursor-pointer">
								{editingCoordinator ? "Update" : "Add"}
							</button>
						</div>
					</div>
				</div>
			)}
		</div>
	);
};

export default OJTCoordinatorsTab;
