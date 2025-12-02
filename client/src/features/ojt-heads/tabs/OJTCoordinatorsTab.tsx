import { useState, useEffect, useMemo } from "react";
import {
	createOJTCoordinator,
	getOJTCoordinators,
	toggleOJTCoordinatorStatus,
	updateOJTCoordinator,
} from "../../../services/ojt-coordinator.service";
import Modal from "../modal/Modal";
import { getEnabledDepartments } from "../../../services/dropdown.service";
import Swal from "sweetalert2";
import { FaChevronLeft, FaChevronRight, FaSearch } from "react-icons/fa";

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
			Swal.fire(
				"Error",
				error?.response?.data?.message || "Something went wrong.",
				"error"
			);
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
			<div className="flex justify-between items-center">
				<h2 className="text-2xl poppins-semibold text-gray-800">OJT Coordinators</h2>
				<button
					className="px-4 py-2 bg-green-500 text-white rounded-xs hover:bg-green-600 poppins-medium cursor-pointer"
					onClick={() => setShowModal(true)}>
					Add Coordinator
				</button>
			</div>

			{/* Search and Filter Controls */}
			<div className="bg-gray-50 border border-gray-200 rounded-xs p-4 space-y-3">
				<div className="flex flex-col md:flex-row md:items-center gap-3">
					<div className="relative flex-1 max-w-md">
						<FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
						<input
							type="text"
							placeholder="Search by name..."
							className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xs focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular bg-white"
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
						/>
					</div>
					<select
						className="border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular cursor-pointer bg-white"
						value={selectedDepartment}
						onChange={(e) => setSelectedDepartment(e.target.value)}>
						<option value="all">All Departments</option>
						{departments.map((dept: any) => (
							<option key={dept.department_id} value={dept.department_id}>
								{dept.department_name}
							</option>
						))}
					</select>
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
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Name</th>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Email</th>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Department</th>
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
							) : filteredCoordinators.length === 0 ? (
								<tr>
									<td colSpan={5} className="p-8 text-center text-gray-500 poppins-regular">No coordinators found</td>
								</tr>
							) : (
								paginatedCoordinators.map((coord: any) => (
									<tr key={coord.ojt_coordinator_id} className="hover:bg-gray-50">
										<td className="px-4 py-3 poppins-regular text-gray-800">
											{coord.first_name} {coord.middle_name ? `${coord.middle_name} ` : ""}
											{coord.last_name}
										</td>
										<td className="px-4 py-3 poppins-regular text-gray-600">{coord.user?.email || "N/A"}</td>
										<td className="px-4 py-3 poppins-regular text-gray-600">
											{departments.find((d: any) => d.department_id === coord.department_id)?.department_name || "N/A"}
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
							Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, filteredCoordinators.length)} of{" "}
							{filteredCoordinators.length} entries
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
						{editingCoordinator ? "Edit Coordinator" : "Add Coordinator"}
					</h3>
					<form onSubmit={handleSubmit} className="space-y-3">
						<input
							type="text"
							placeholder="First Name"
							className="w-full p-2 border rounded"
							value={formData.first_name}
							onChange={(e) =>
								setFormData({ ...formData, first_name: e.target.value })
							}
							required
						/>
						<input
							type="text"
							placeholder="Middle Name"
							className="w-full p-2 border rounded"
							value={formData.middle_name}
							onChange={(e) =>
								setFormData({ ...formData, middle_name: e.target.value })
							}
						/>
						<input
							type="text"
							placeholder="Last Name"
							className="w-full p-2 border rounded"
							value={formData.last_name}
							onChange={(e) =>
								setFormData({ ...formData, last_name: e.target.value })
							}
							required
						/>
						{!editingCoordinator && (
							<input
								type="email"
								placeholder="Email"
								className="w-full p-2 border rounded"
								value={formData.email}
								onChange={(e) =>
									setFormData({ ...formData, email: e.target.value })
								}
								required
							/>
						)}

						<select
							className="w-full p-2 border rounded"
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
								{editingCoordinator ? "Update" : "Add"}
							</button>
						</div>
					</form>
				</Modal>
			)}
		</div>
	);
};

export default OJTCoordinatorsTab;
