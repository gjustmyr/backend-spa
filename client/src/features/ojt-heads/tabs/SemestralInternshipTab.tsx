import { useState, useEffect, useMemo } from "react";
import Swal from "sweetalert2";
import Modal from "../modal/Modal";
import { getOJTCoordinators } from "../../../services/ojt-coordinator.service";
import {
	createSemestralInternship,
	updateSemestralInternship,
	toggleSemestralInternshipStatus,
	getSemestralInternships,
} from "../../../services/semestral-internship.service";
import { getSectionsByCoordinator } from "../../../services/section.service";
import { FaChevronLeft, FaChevronRight, FaSearch } from "react-icons/fa";

interface Listing {
	ojt_coordinator_id: string;
	section: string; // section id
}

interface InternshipForm {
	academic_year: string;
	semestral: string;
	listings: Listing[];
}

const SemestralInternshipTab = () => {
	const [internships, setInternships] = useState<any[]>([]);
	const [coordinators, setCoordinators] = useState<any[]>([]);
	const [loading, setLoading] = useState(true);
	const [showModal, setShowModal] = useState(false);
	const [editingInternship, setEditingInternship] = useState<any>(null);
	const [searchTerm, setSearchTerm] = useState("");
	const [currentPage, setCurrentPage] = useState(1);
	const [itemsPerPage, setItemsPerPage] = useState(10);

	const [availableSections, setAvailableSections] = useState<{
		[key: number]: any[];
	}>({});

	const [formData, setFormData] = useState<InternshipForm>({
		academic_year: "",
		semestral: "",
		listings: [{ ojt_coordinator_id: "", section: "" }],
	});

	const generateAcademicYears = () => {
		const startYear = 2020;
		const currentYear = new Date().getFullYear();
		const years = [];
		for (let y = startYear; y <= currentYear; y++) {
			years.push(`${y}-${y + 1}`);
		}
		return years;
	};

	const fetchInternships = async () => {
		setLoading(true);
		try {
			const data = await getSemestralInternships();
			setInternships(data);
		} catch (err) {
			console.error(err);
			Swal.fire("Error", "Failed to load internships.", "error");
		} finally {
			setLoading(false);
		}
	};

	const fetchCoordinators = async () => {
		try {
			const data = await getOJTCoordinators();
			setCoordinators(data);
		} catch (err) {
			console.error(err);
		}
	};

	useEffect(() => {
		fetchInternships();
		fetchCoordinators();
	}, []);

	const filteredInternships = useMemo(() => {
		return internships.filter((internship) =>
			internship.academic_year.toLowerCase().includes(searchTerm.toLowerCase())
		);
	}, [internships, searchTerm]);

	// Pagination calculations
	const totalPages = Math.ceil(filteredInternships.length / itemsPerPage);
	const paginatedInternships = useMemo(() => {
		const start = (currentPage - 1) * itemsPerPage;
		return filteredInternships.slice(start, start + itemsPerPage);
	}, [filteredInternships, currentPage, itemsPerPage]);

	useEffect(() => {
		setCurrentPage(1);
	}, [searchTerm]);

	const resetForm = () => {
		setShowModal(false);
		setEditingInternship(null);
		setFormData({
			academic_year: "",
			semestral: "",
			listings: [{ ojt_coordinator_id: "", section: "" }],
		});
		setAvailableSections({});
	};

	const handleSubmit = async (e: any) => {
		e.preventDefault();
		try {
			if (editingInternship) {
				await updateSemestralInternship(
					editingInternship.semestral_internship_id,
					formData
				);
				Swal.fire("Updated!", "Internship updated successfully.", "success");
			} else {
				await createSemestralInternship(formData);
				Swal.fire("Created!", "Internship added successfully.", "success");
			}
			resetForm();
			fetchInternships();
		} catch (err: any) {
			console.error(err);
			Swal.fire(
				"Error",
				err?.response?.data?.message || "Something went wrong.",
				"error"
			);
		}
	};

	const handleEdit = (internship: any) => {
		setEditingInternship(internship);
		setFormData({
			academic_year: internship.academic_year,
			semestral: internship.semestral,
			listings: internship.semestral_internship_listings.map((l: any) => ({
				ojt_coordinator_id: l.ojt_coordinator_id.toString(),
				section: l.section_id.toString(),
			})),
		});

		internship.semestral_internship_listings.forEach(
			async (listing: any, index: number) => {
				if (listing.ojt_coordinator_id) {
					try {
						const sections = await getSectionsByCoordinator(
							Number(listing.ojt_coordinator_id)
						);
						setAvailableSections((prev) => ({ ...prev, [index]: sections }));
					} catch (err) {
						console.error(err);
					}
				}
			}
		);

		setShowModal(true);
	};

	const handleListingChange = async (
		index: number,
		field: keyof Listing,
		value: any
	) => {
		const updatedListings = [...formData.listings];
		updatedListings[index][field] = value;
		setFormData({ ...formData, listings: updatedListings });

		if (field === "ojt_coordinator_id" && value) {
			try {
				const sections = await getSectionsByCoordinator(Number(value));
				setAvailableSections((prev) => ({ ...prev, [index]: sections }));
				updatedListings[index].section = "";
				setFormData({ ...formData, listings: updatedListings });
			} catch (err) {
				console.error(err);
			}
		}
	};

	const addListing = () => {
		setFormData({
			...formData,
			listings: [...formData.listings, { ojt_coordinator_id: "", section: "" }],
		});
	};

	const removeListing = (index: number) => {
		const updated = formData.listings.filter((_, i) => i !== index);
		setFormData({ ...formData, listings: updated });
		const updatedSections = { ...availableSections };
		delete updatedSections[index];
		setAvailableSections(updatedSections);
	};

	const handleToggleStatus = async (internship: any) => {
		const action = internship.status === "opened" ? "Close" : "Open";
		const result = await Swal.fire({
			title: `${action} Internship?`,
			text: `Are you sure you want to ${action.toLowerCase()} this internship?`,
			icon: "warning",
			showCancelButton: true,
			confirmButtonText: `Yes, ${action}`,
		});

		if (result.isConfirmed) {
			try {
				await toggleSemestralInternshipStatus(
					internship.semestral_internship_id
				);
				fetchInternships();
				Swal.fire(
					`${action}d!`,
					`Internship has been ${action.toLowerCase()}d.`,
					"success"
				);
			} catch (err) {
				console.error(err);
				Swal.fire("Error", "Failed to update status.", "error");
			}
		}
	};

	return (
		<div className="space-y-6">
			<div className="flex justify-between items-center">
				<h2 className="text-2xl poppins-semibold text-gray-800">Semestral Internships</h2>
				<button
					className="px-4 py-2 bg-green-500 text-white rounded-xs hover:bg-green-600 poppins-medium cursor-pointer"
					onClick={() => setShowModal(true)}>
					Add Internship
				</button>
			</div>

			{/* Search */}
			<div className="bg-gray-50 border border-gray-200 rounded-xs p-4">
				<div className="relative flex-1 max-w-md">
					<FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
					<input
						type="text"
						placeholder="Search by academic year..."
						className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xs focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular bg-white"
						value={searchTerm}
						onChange={(e) => setSearchTerm(e.target.value)}
					/>
				</div>
			</div>

			{/* Table */}
			<div className="bg-white border border-gray-200 rounded-xs overflow-hidden shadow-sm">
				<div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
					<h4 className="poppins-semibold text-gray-700">Semestral Internships</h4>
				</div>
				<div className="overflow-x-auto">
					<table className="w-full">
						<thead className="bg-gray-50">
							<tr>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Academic Year</th>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Semestral</th>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Status</th>
								<th className="px-4 py-3 text-center text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Actions</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-gray-200">
							{loading ? (
								<tr>
									<td colSpan={4} className="p-8 text-center">
										<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500 mx-auto"></div>
									</td>
								</tr>
							) : filteredInternships.length === 0 ? (
								<tr>
									<td colSpan={4} className="p-8 text-center text-gray-500 poppins-regular">No internships found</td>
								</tr>
							) : (
								paginatedInternships.map((internship) => (
									<tr key={internship.semestral_internship_id} className="hover:bg-gray-50">
										<td className="px-4 py-3 poppins-regular text-gray-800">{internship.academic_year}</td>
										<td className="px-4 py-3 poppins-regular text-gray-800">{internship.semestral}</td>
										<td className="px-4 py-3">
											<span
												className={`px-3 py-1 rounded-xs text-xs poppins-medium ${
													internship.status === "opened"
														? "bg-green-100 text-green-700"
														: "bg-red-100 text-red-700"
												}`}>
												{internship.status}
											</span>
										</td>
										<td className="px-4 py-3 text-center">
											<div className="flex items-center justify-center gap-2">
												<button
													className="px-3 py-1 bg-yellow-400 text-white text-sm rounded-xs hover:bg-yellow-500 poppins-medium cursor-pointer"
													onClick={() => handleEdit(internship)}>
													Edit
												</button>
												<button
													className={`px-3 py-1 text-sm rounded-xs text-white poppins-medium cursor-pointer ${
														internship.status === "opened"
															? "bg-red-500 hover:bg-red-600"
															: "bg-green-500 hover:bg-green-600"
													}`}
													onClick={() => handleToggleStatus(internship)}>
													{internship.status === "opened" ? "Close" : "Open"}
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

			{/* Modal Form */}
			{showModal && (
				<Modal onClose={resetForm}>
					<h3 className="text-lg poppins-semibold mb-4">
						{editingInternship ? "Edit Internship" : "Add Internship"}
					</h3>
					<form onSubmit={handleSubmit} className="space-y-3">
						<select
							className="w-full p-2 border rounded"
							value={formData.academic_year}
							onChange={(e) =>
								setFormData({ ...formData, academic_year: e.target.value })
							}
							required>
							<option value="">Select Academic Year</option>
							{generateAcademicYears().map((year) => (
								<option key={year} value={year}>
									{year}
								</option>
							))}
						</select>
						<select
							className="w-full p-2 border rounded"
							value={formData.semestral}
							onChange={(e) =>
								setFormData({ ...formData, semestral: e.target.value })
							}
							required>
							<option value="">Select Semestral</option>
							<option value="1st Semester">1st Semester</option>
							<option value="2nd Semester">2nd Semester</option>
							<option value="Midterm">Midterm</option>
						</select>

						<h4 className="poppins-semibold">Listings</h4>
						{formData.listings.map((listing, index) => (
							<div key={index} className="border p-2 mb-2 rounded">
								<select
									className="w-full p-2 border rounded mb-2"
									value={listing.ojt_coordinator_id}
									onChange={(e) =>
										handleListingChange(
											index,
											"ojt_coordinator_id",
											e.target.value
										)
									}
									required>
									<option value="">Select Coordinator</option>
									{coordinators.map((coord) => (
										<option
											key={coord.ojt_coordinator_id}
											value={coord.ojt_coordinator_id}>
											{coord.first_name} {coord.last_name}
										</option>
									))}
								</select>

								<select
									className="w-full p-2 border rounded mb-2"
									value={listing.section}
									onChange={(e) =>
										handleListingChange(index, "section", e.target.value)
									}
									required>
									<option value="">Select Section</option>
									{availableSections[index]?.map((section) => (
										<option key={section.section_id} value={section.section_id}>
											{section.section_name}
										</option>
									))}
								</select>

								{formData.listings.length > 1 && (
									<button
										type="button"
										className="mt-2 px-2 py-1 bg-red-500 text-white rounded hover:bg-red-600"
										onClick={() => removeListing(index)}>
										Remove
									</button>
								)}
							</div>
						))}

						<button
							type="button"
							className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 poppins-medium"
							onClick={addListing}>
							Add Listing
						</button>

						<div className="flex justify-end space-x-2 mt-4">
							<button
								type="button"
								className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400"
								onClick={resetForm}>
								Cancel
							</button>
							<button
								type="submit"
								className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-green-500">
								{editingInternship ? "Update" : "Add"}
							</button>
						</div>
					</form>
				</Modal>
			)}
		</div>
	);
};

export default SemestralInternshipTab;
