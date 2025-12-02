import { useState, useEffect, useMemo } from "react";
import { getIndustries } from "../../../services/dropdown.service";
import Modal from "../modal/Modal";
import {
	createEmployer,
	getEmployers,
	toggleEmployerStatus,
	updateEmployer,
} from "../../../services/employee.service";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";

const EmployerTabs = () => {
	const [employers, setEmployers] = useState<any[]>([]);
	const [industries, setIndustries] = useState<any[]>([]);
	const [loading, setLoading] = useState(true);
	const [showModal, setShowModal] = useState(false);
	const [editingEmployer, setEditingEmployer] = useState<any>(null);
	const [currentPage, setCurrentPage] = useState(1);
	const [itemsPerPage, setItemsPerPage] = useState(10);
	const [formData, setFormData] = useState<any>({
		company_name: "",
		industry_id: "",
		contact_email: "",
		moa_file: null,
		signed_date: "",
		expiration_date: "",
	});

	// Pagination calculations
	const totalPages = Math.ceil(employers.length / itemsPerPage);
	const paginatedEmployers = useMemo(() => {
		const start = (currentPage - 1) * itemsPerPage;
		return employers.slice(start, start + itemsPerPage);
	}, [employers, currentPage, itemsPerPage]);

	// Fetch employers
	const fetchEmployers = async () => {
		setLoading(true);
		try {
			const data = await getEmployers();
			setEmployers(data);
		} catch (error) {
			console.error(error);
		} finally {
			setLoading(false);
		}
	};

	// Fetch industries
	const fetchIndustries = async () => {
		try {
			const data = await getIndustries();
			setIndustries(data);
		} catch (error) {
			console.error(error);
		}
	};

	useEffect(() => {
		fetchEmployers();
		fetchIndustries();
	}, []);

	// Submit form
	const handleSubmit = async (e: any) => {
		e.preventDefault();
		try {
			const payload = new FormData();
			payload.append("company_name", formData.company_name);
			payload.append("industry_id", formData.industry_id);
			payload.append("contact_email", formData.contact_email);
			payload.append("signed_date", formData.signed_date);
			payload.append("expiration_date", formData.expiration_date);
			if (formData.moa_file) payload.append("moa_file", formData.moa_file);

			if (editingEmployer) {
				await updateEmployer(editingEmployer.employer_id, payload);
			} else {
				await createEmployer(payload);
			}

			setShowModal(false);
			setEditingEmployer(null);
			setFormData({
				company_name: "",
				industry_id: "",
				contact_email: "",
				moa_file: null,
				signed_date: "",
				expiration_date: "",
			});
			fetchEmployers();
		} catch (error) {
			console.error(error);
		}
	};

	// Edit employer
	const handleEdit = (employer: any) => {
		setEditingEmployer(employer);
		setFormData({
			company_name: employer.company_name,
			industry_id: employer.industry_id,
			contact_email: employer.contact_email,
			moa_file: null,
			signed_date: employer.moa?.signed_date?.split("T")[0] || "",
			expiration_date: employer.moa?.expiration_date?.split("T")[0] || "",
		});
		setShowModal(true);
	};

	// Toggle status
	const handleToggleStatus = async (employer: any) => {
		try {
			await toggleEmployerStatus(employer.employer_id);
			fetchEmployers();
		} catch (error) {
			console.error(error);
		}
	};

	return (
		<div className="space-y-6">
			<div className="flex justify-between items-center">
				<h2 className="text-2xl poppins-semibold text-gray-800">Employers</h2>
				<button
					className="px-4 py-2 bg-green-500 text-white rounded-xs hover:bg-green-600 poppins-medium cursor-pointer"
					onClick={() => setShowModal(true)}>
					Add Employer
				</button>
			</div>

			{/* Table */}
			<div className="bg-white border border-gray-200 rounded-xs overflow-hidden shadow-sm">
				<div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
					<h4 className="poppins-semibold text-gray-700">Employers</h4>
				</div>
				<div className="overflow-x-auto">
					<table className="w-full">
						<thead className="bg-gray-50">
							<tr>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Company Name</th>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Industry</th>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Email</th>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">MOA Document</th>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Signed Date</th>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Expiration Date</th>
								<th className="px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Status</th>
								<th className="px-4 py-3 text-center text-xs poppins-semibold text-gray-600 uppercase tracking-wider">Actions</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-gray-200">
							{loading ? (
								<tr>
									<td colSpan={8} className="p-8 text-center">
										<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500 mx-auto"></div>
									</td>
								</tr>
							) : employers.length === 0 ? (
								<tr>
									<td colSpan={8} className="p-8 text-center text-gray-500 poppins-regular">No employers found</td>
								</tr>
							) : (
								paginatedEmployers.map((emp: any) => (
									<tr key={emp.employer_id} className="hover:bg-gray-50">
										<td className="px-4 py-3 poppins-regular text-gray-800">{emp.company_name}</td>
										<td className="px-4 py-3 poppins-regular text-gray-600">
											{industries.find((i: any) => i.industry_id === emp.industry_id)?.industry_name || "N/A"}
										</td>
										<td className="px-4 py-3 poppins-regular text-gray-600">{emp.contact_email || "N/A"}</td>
										<td className="px-4 py-3 poppins-regular text-gray-600">
											{emp.moas && emp.moas.length > 0 ? (
												<a
													href={emp.moas[0].document_url}
													target="_blank"
													rel="noopener noreferrer"
													className="text-blue-500 hover:underline">
													Open MOA
												</a>
											) : (
												"N/A"
											)}
										</td>
										<td className="px-4 py-3 poppins-regular text-gray-600">
											{emp.moas?.[0]?.signed_date?.split("T")[0] || "N/A"}
										</td>
										<td className="px-4 py-3 poppins-regular text-gray-600">
											{emp.moas?.[0]?.expiration_date?.split("T")[0] || "N/A"}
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
													className="px-3 py-1 bg-yellow-400 text-white text-sm rounded-xs poppins-medium hover:bg-yellow-500 transition cursor-pointer"
													onClick={() => handleEdit(emp)}>
													Edit
												</button>
												<button
													className={`px-3 py-1 text-sm rounded-xs poppins-medium text-white transition cursor-pointer ${
														emp.status === "enabled"
															? "bg-red-500 hover:bg-red-600"
															: "bg-green-500 hover:bg-green-600"
													}`}
													onClick={() => handleToggleStatus(emp)}>
													{emp.status === "enabled" ? "Disable" : "Enable"}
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
			{!loading && employers.length > 0 && totalPages > 0 && (
				<div className="bg-gray-50 border border-gray-200 rounded-xs p-4 flex flex-wrap justify-between items-center gap-4">
					<div className="flex items-center gap-4">
						<span className="text-sm poppins-regular text-gray-600">
							Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, employers.length)} of{" "}
							{employers.length} entries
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
						{editingEmployer ? "Edit Employer" : "Add Employer"}
					</h3>
					<form onSubmit={handleSubmit} className="space-y-3">
						<input
							type="text"
							placeholder="Company Name"
							className="w-full p-2 border rounded"
							value={formData.company_name}
							onChange={(e) =>
								setFormData({ ...formData, company_name: e.target.value })
							}
							required
						/>

						<input
							type="email"
							placeholder="Contact Email"
							className="w-full p-2 border rounded"
							value={formData.contact_email}
							onChange={(e) =>
								setFormData({ ...formData, contact_email: e.target.value })
							}
							required
						/>

						<select
							className="w-full p-2 border rounded"
							value={formData.industry_id}
							onChange={(e) =>
								setFormData({ ...formData, industry_id: e.target.value })
							}
							required>
							<option value="">Select Industry</option>
							{industries.map((ind: any) => (
								<option key={ind.industry_id} value={ind.industry_id}>
									{ind.industry_name}
								</option>
							))}
						</select>

						<input
							type="file"
							accept="application/pdf"
							onChange={(e: any) =>
								setFormData({ ...formData, moa_file: e.target.files[0] })
							}
						/>

						<div className="flex space-x-2">
							<input
								type="date"
								className="w-1/2 p-2 border rounded"
								value={formData.signed_date}
								onChange={(e) =>
									setFormData({ ...formData, signed_date: e.target.value })
								}
								required
							/>
							<input
								type="date"
								className="w-1/2 p-2 border rounded"
								value={formData.expiration_date}
								onChange={(e) =>
									setFormData({ ...formData, expiration_date: e.target.value })
								}
								required
							/>
						</div>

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
								{editingEmployer ? "Update" : "Add"}
							</button>
						</div>
					</form>
				</Modal>
			)}
		</div>
	);
};

export default EmployerTabs;
