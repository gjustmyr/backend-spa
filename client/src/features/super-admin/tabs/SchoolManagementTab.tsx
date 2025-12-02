import { useState, useEffect, useCallback } from "react";
import Swal from "sweetalert2";
import { FaUniversity, FaGraduationCap, FaUsers, FaBook, FaSearch, FaChevronLeft, FaChevronRight } from "react-icons/fa";
import { AiOutlinePlus, AiOutlineEdit, AiOutlineDelete } from "react-icons/ai";

// Types
interface Department {
	department_id: number;
	department_name: string;
	department_abbv: string;
	department_dean: string;
	status: string;
}

interface Program {
	program_id: number;
	program_name: string;
	program_abbv: string;
	status: string;
	department_id: number;
	department?: Department;
}

interface Major {
	major_id: number;
	major_name: string;
	major_abbv: string;
	status: string;
}

interface Section {
	section_id: number;
	section_name: string;
	year_level: string;
	semestral: string;
	status: string;
	program_id: number;
	major_id: number;
	program?: Program;
	major?: Major;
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

const SchoolManagementTab = () => {
	const [activeSubTab, setActiveSubTab] = useState("departments");
	const [loading, setLoading] = useState(false);
	const [searchTerm, setSearchTerm] = useState("");
	const debouncedSearch = useDebounce(searchTerm, 400);

	// Filter states
	const [departmentFilter, setDepartmentFilter] = useState("");
	const [programFilter, setProgramFilter] = useState("");
	const [majorFilter, setMajorFilter] = useState("");
	const [yearLevelFilter, setYearLevelFilter] = useState("");
	const [semesterFilter, setSemesterFilter] = useState("");

	// Pagination states
	const [currentPage, setCurrentPage] = useState(1);
	const [itemsPerPage, setItemsPerPage] = useState(10);
	const [pagination, setPagination] = useState<Pagination | null>(null);

	// Data states (for tables - paginated)
	const [departments, setDepartments] = useState<Department[]>([]);
	const [programs, setPrograms] = useState<Program[]>([]);
	const [majors, setMajors] = useState<Major[]>([]);
	const [sections, setSections] = useState<Section[]>([]);

	// Dropdown data states (all records for filters/forms)
	const [allDepartments, setAllDepartments] = useState<Department[]>([]);
	const [allPrograms, setAllPrograms] = useState<Program[]>([]);
	const [allMajors, setAllMajors] = useState<Major[]>([]);

	// Modal states
	const [showModal, setShowModal] = useState(false);
	const [modalMode, setModalMode] = useState<"add" | "edit">("add");
	const [selectedItem, setSelectedItem] = useState<any>(null);
	const [formData, setFormData] = useState<any>({});

	const subTabs = [
		{ id: "departments", label: "Departments", icon: <FaUniversity size={16} /> },
		{ id: "programs", label: "Programs", icon: <FaGraduationCap size={16} /> },
		{ id: "majors", label: "Majors", icon: <FaBook size={16} /> },
		{ id: "sections", label: "Sections", icon: <FaUsers size={16} /> },
	];

	// Fetch ALL data for dropdowns (no pagination)
	const fetchAllDropdownData = async () => {
		try {
			const [deptRes, progRes, majorRes] = await Promise.all([
				fetch(`${API_URL}/super-admin/departments?all=true`, { headers: getAuthHeaders() }),
				fetch(`${API_URL}/super-admin/programs?all=true`, { headers: getAuthHeaders() }),
				fetch(`${API_URL}/super-admin/majors?all=true`, { headers: getAuthHeaders() }),
			]);
			const [deptData, progData, majorData] = await Promise.all([
				deptRes.json(),
				progRes.json(),
				majorRes.json(),
			]);
			setAllDepartments(deptData.data || []);
			setAllPrograms(progData.data || []);
			setAllMajors(majorData.data || []);
		} catch (error) {
			console.error("Error fetching dropdown data:", error);
		}
	};

	// Fetch paginated departments
	const fetchDepartments = useCallback(async () => {
		try {
			setLoading(true);
			const params = new URLSearchParams({
				page: currentPage.toString(),
				limit: itemsPerPage.toString(),
			});
			if (debouncedSearch) params.append("search", debouncedSearch);

			const response = await fetch(`${API_URL}/super-admin/departments?${params}`, {
				headers: getAuthHeaders(),
			});
			if (!response.ok) throw new Error("Failed to fetch departments");
			const result = await response.json();
			setDepartments(result.data || []);
			setPagination(result.pagination || null);
		} catch (error: any) {
			console.error(error);
			Swal.fire("Error", error.message || "Failed to load departments", "error");
		} finally {
			setLoading(false);
		}
	}, [currentPage, itemsPerPage, debouncedSearch]);

	// Fetch paginated programs
	const fetchPrograms = useCallback(async () => {
		try {
			setLoading(true);
			const params = new URLSearchParams({
				page: currentPage.toString(),
				limit: itemsPerPage.toString(),
			});
			if (debouncedSearch) params.append("search", debouncedSearch);
			if (departmentFilter) params.append("department_id", departmentFilter);

			const response = await fetch(`${API_URL}/super-admin/programs?${params}`, {
				headers: getAuthHeaders(),
			});
			if (!response.ok) throw new Error("Failed to fetch programs");
			const result = await response.json();
			setPrograms(result.data || []);
			setPagination(result.pagination || null);
		} catch (error: any) {
			console.error(error);
			Swal.fire("Error", error.message || "Failed to load programs", "error");
		} finally {
			setLoading(false);
		}
	}, [currentPage, itemsPerPage, debouncedSearch, departmentFilter]);

	// Fetch paginated majors
	const fetchMajors = useCallback(async () => {
		try {
			setLoading(true);
			const params = new URLSearchParams({
				page: currentPage.toString(),
				limit: itemsPerPage.toString(),
			});
			if (debouncedSearch) params.append("search", debouncedSearch);

			const response = await fetch(`${API_URL}/super-admin/majors?${params}`, {
				headers: getAuthHeaders(),
			});
			if (!response.ok) throw new Error("Failed to fetch majors");
			const result = await response.json();
			setMajors(result.data || []);
			setPagination(result.pagination || null);
		} catch (error: any) {
			console.error(error);
		} finally {
			setLoading(false);
		}
	}, [currentPage, itemsPerPage, debouncedSearch]);

	// Fetch paginated sections
	const fetchSections = useCallback(async () => {
		try {
			setLoading(true);
			const params = new URLSearchParams({
				page: currentPage.toString(),
				limit: itemsPerPage.toString(),
			});
			if (debouncedSearch) params.append("search", debouncedSearch);
			if (programFilter) params.append("program_id", programFilter);
			if (majorFilter) params.append("major_id", majorFilter);
			if (yearLevelFilter) params.append("year_level", yearLevelFilter);
			if (semesterFilter) params.append("semestral", semesterFilter);

			const response = await fetch(`${API_URL}/super-admin/sections?${params}`, {
				headers: getAuthHeaders(),
			});
			if (!response.ok) throw new Error("Failed to fetch sections");
			const result = await response.json();
			setSections(result.data || []);
			setPagination(result.pagination || null);
		} catch (error: any) {
			console.error(error);
			Swal.fire("Error", error.message || "Failed to load sections", "error");
		} finally {
			setLoading(false);
		}
	}, [currentPage, itemsPerPage, debouncedSearch, programFilter, majorFilter, yearLevelFilter, semesterFilter]);

	// Initial load for dropdown data
	useEffect(() => {
		fetchAllDropdownData();
	}, []);

	// Fetch data based on active tab and filters
	useEffect(() => {
		if (activeSubTab === "departments") fetchDepartments();
		else if (activeSubTab === "programs") fetchPrograms();
		else if (activeSubTab === "majors") fetchMajors();
		else if (activeSubTab === "sections") fetchSections();
	}, [activeSubTab, fetchDepartments, fetchPrograms, fetchMajors, fetchSections]);

	// Reset page when switching tabs or changing filters
	useEffect(() => {
		setCurrentPage(1);
	}, [activeSubTab, debouncedSearch, departmentFilter, programFilter, majorFilter, yearLevelFilter, semesterFilter]);

	// Clear filters when switching tabs
	useEffect(() => {
		setSearchTerm("");
		setDepartmentFilter("");
		setProgramFilter("");
		setMajorFilter("");
		setYearLevelFilter("");
		setSemesterFilter("");
	}, [activeSubTab]);

	// Get current data based on active tab (no client-side filtering needed now)
	const getFilteredData = () => {
		switch (activeSubTab) {
			case "departments":
				return departments;
			case "programs":
				return programs;
			case "majors":
				return majors;
			case "sections":
				return sections;
			default:
				return [];
		}
	};

	// Initialize form data based on active tab
	const getInitialFormData = (item?: any) => {
		if (item) return { ...item };
		return {
			department_name: "",
			department_abbv: "",
			department_dean: "",
			program_name: "",
			program_abbv: "",
			department_id: "",
			major_name: "",
			major_abbv: "",
			section_name: "",
			section_names: [""],
			year_level: "",
			semestral: "",
			program_id: "",
			major_id: "",
			status: "enabled",
		};
	};

	// CRUD handlers
	const handleAdd = () => {
		setModalMode("add");
		setSelectedItem(null);
		setFormData(getInitialFormData());
		setShowModal(true);
	};

	const handleEdit = (item: any) => {
		setModalMode("edit");
		setSelectedItem(item);
		setFormData(getInitialFormData(item));
		setShowModal(true);
	};

	const handleDelete = async (id: number, type: string) => {
		const result = await Swal.fire({
			title: "Are you sure?",
			text: "This action cannot be undone!",
			icon: "warning",
			showCancelButton: true,
			confirmButtonColor: "#d33",
			cancelButtonColor: "#3085d6",
			confirmButtonText: "Yes, delete it!",
		});

		if (result.isConfirmed) {
			try {
				const response = await fetch(`${API_URL}/super-admin/${type}/${id}`, {
					method: "DELETE",
					headers: getAuthHeaders(),
				});
				if (!response.ok) throw new Error("Failed to delete");
				Swal.fire("Deleted!", "The item has been deleted.", "success");
				// Refresh data and dropdown data
				fetchAllDropdownData();
				if (type === "departments") fetchDepartments();
				else if (type === "programs") fetchPrograms();
				else if (type === "majors") fetchMajors();
				else if (type === "sections") fetchSections();
			} catch (error: any) {
				Swal.fire("Error", error.message || "Failed to delete", "error");
			}
		}
	};

	const handleSave = async (formData: any) => {
		try {
			// Handle multiple sections when adding
			if (activeSubTab === "sections" && modalMode === "add" && formData.section_names) {
				const sectionNames = formData.section_names
					.map((name: string) => name.trim())
					.filter((name: string) => name.length > 0);

				if (sectionNames.length === 0) {
					Swal.fire("Error", "Please enter at least one section name", "error");
					return;
				}

				// Create sections one by one
				let successCount = 0;
				let errorCount = 0;

				for (const sectionName of sectionNames) {
					try {
						const response = await fetch(`${API_URL}/super-admin/sections`, {
							method: "POST",
							headers: getAuthHeaders(),
							body: JSON.stringify({
								section_name: sectionName,
								year_level: formData.year_level,
								semestral: formData.semestral,
								program_id: formData.program_id,
								major_id: formData.major_id,
								status: formData.status || "enabled",
							}),
						});
						if (response.ok) {
							successCount++;
						} else {
							errorCount++;
						}
					} catch {
						errorCount++;
					}
				}

				if (successCount > 0) {
					Swal.fire(
						"Success",
						`${successCount} section(s) added successfully!${errorCount > 0 ? ` (${errorCount} failed)` : ""}`,
						"success"
					);
				} else {
					Swal.fire("Error", "Failed to add sections", "error");
				}

				setShowModal(false);
				fetchSections();
				return;
			}

			// Normal single item save
			const endpoint = `${API_URL}/super-admin/${activeSubTab}${
				modalMode === "edit" ? `/${selectedItem[`${activeSubTab.slice(0, -1)}_id`]}` : ""
			}`;
			const response = await fetch(endpoint, {
				method: modalMode === "add" ? "POST" : "PUT",
				headers: getAuthHeaders(),
				body: JSON.stringify(formData),
			});
			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.message || "Failed to save");
			}
			Swal.fire("Success", `${activeSubTab.slice(0, -1)} saved successfully!`, "success");
			setShowModal(false);
			// Refresh data and dropdown data
			fetchAllDropdownData();
			if (activeSubTab === "departments") fetchDepartments();
			else if (activeSubTab === "programs") fetchPrograms();
			else if (activeSubTab === "majors") fetchMajors();
			else if (activeSubTab === "sections") fetchSections();
		} catch (error: any) {
			Swal.fire("Error", error.message || "Failed to save", "error");
		}
	};

	// Render table based on active sub-tab
	const renderTable = () => {
		if (loading) {
			return (
				<div className="flex justify-center items-center py-10">
					<div className="text-gray-500 poppins-regular">Loading...</div>
				</div>
			);
		}

		const filteredData = getFilteredData();

		switch (activeSubTab) {
			case "departments":
				const filteredDepts = filteredData as Department[];
				return (
					<table className="w-full text-left border-collapse">
						<thead>
							<tr className="bg-gray-100">
								<th className="p-3 poppins-medium text-gray-700">Department Name</th>
								<th className="p-3 poppins-medium text-gray-700">Abbreviation</th>
								<th className="p-3 poppins-medium text-gray-700">Dean</th>
								<th className="p-3 poppins-medium text-gray-700">Status</th>
								<th className="p-3 poppins-medium text-gray-700">Actions</th>
							</tr>
						</thead>
						<tbody>
							{filteredDepts.map((dept) => (
								<tr key={dept.department_id} className="border-b hover:bg-gray-50">
									<td className="p-3 poppins-regular">{dept.department_name}</td>
									<td className="p-3 poppins-regular">{dept.department_abbv}</td>
									<td className="p-3 poppins-regular">
										{dept.department_dean ? (
											<span className="text-gray-800">{dept.department_dean}</span>
										) : (
											<span className="text-gray-400 italic">Not assigned</span>
										)}
									</td>
									<td className="p-3">
										<span
											className={`px-2 py-1 rounded-xs text-xs poppins-medium ${
												dept.status === "enabled"
													? "bg-green-100 text-green-700"
													: "bg-red-100 text-red-700"
											}`}>
											{dept.status}
										</span>
									</td>
									<td className="p-3 flex gap-2">
										<button
											onClick={() => handleEdit(dept)}
											className="p-2 text-blue-500 hover:bg-blue-100 rounded-xs cursor-pointer"
											title="Edit">
											<AiOutlineEdit size={18} />
										</button>
										<button
											onClick={() => handleDelete(dept.department_id, "departments")}
											className="p-2 text-red-500 hover:bg-red-100 rounded-xs cursor-pointer"
											title="Delete">
											<AiOutlineDelete size={18} />
										</button>
									</td>
								</tr>
							))}
							{filteredDepts.length === 0 && (
								<tr>
									<td colSpan={5} className="p-4 text-center text-gray-500">
										{searchTerm ? "No departments match your search" : "No departments found"}
									</td>
								</tr>
							)}
						</tbody>
					</table>
				);

			case "programs":
				const filteredProgs = filteredData as Program[];
				return (
					<table className="w-full text-left border-collapse">
						<thead>
							<tr className="bg-gray-100">
								<th className="p-3 poppins-medium text-gray-700">Program Name</th>
								<th className="p-3 poppins-medium text-gray-700">Abbreviation</th>
								<th className="p-3 poppins-medium text-gray-700">Department</th>
								<th className="p-3 poppins-medium text-gray-700">Status</th>
								<th className="p-3 poppins-medium text-gray-700">Actions</th>
							</tr>
						</thead>
						<tbody>
							{filteredProgs.map((prog) => (
								<tr key={prog.program_id} className="border-b hover:bg-gray-50">
									<td className="p-3 poppins-regular">{prog.program_name}</td>
									<td className="p-3 poppins-regular">{prog.program_abbv}</td>
									<td className="p-3 poppins-regular">
										{prog.department?.department_abbv || "N/A"}
									</td>
									<td className="p-3">
										<span
											className={`px-2 py-1 rounded-xs text-xs poppins-medium ${
												prog.status === "enabled"
													? "bg-green-100 text-green-700"
													: "bg-red-100 text-red-700"
											}`}>
											{prog.status}
										</span>
									</td>
									<td className="p-3 flex gap-2">
										<button
											onClick={() => handleEdit(prog)}
											className="p-2 text-blue-500 hover:bg-blue-100 rounded-xs cursor-pointer"
											title="Edit">
											<AiOutlineEdit size={18} />
										</button>
										<button
											onClick={() => handleDelete(prog.program_id, "programs")}
											className="p-2 text-red-500 hover:bg-red-100 rounded-xs cursor-pointer"
											title="Delete">
											<AiOutlineDelete size={18} />
										</button>
									</td>
								</tr>
							))}
							{filteredProgs.length === 0 && (
								<tr>
									<td colSpan={5} className="p-4 text-center text-gray-500">
										{searchTerm ? "No programs match your search" : "No programs found"}
									</td>
								</tr>
							)}
						</tbody>
					</table>
				);

			case "majors":
				const filteredMajors = filteredData as Major[];
				return (
					<table className="w-full text-left border-collapse">
						<thead>
							<tr className="bg-gray-100">
								<th className="p-3 poppins-medium text-gray-700">Major Name</th>
								<th className="p-3 poppins-medium text-gray-700">Abbreviation</th>
								<th className="p-3 poppins-medium text-gray-700">Status</th>
								<th className="p-3 poppins-medium text-gray-700">Actions</th>
							</tr>
						</thead>
						<tbody>
							{filteredMajors.map((major) => (
								<tr key={major.major_id} className="border-b hover:bg-gray-50">
									<td className="p-3 poppins-regular">{major.major_name}</td>
									<td className="p-3 poppins-regular">{major.major_abbv}</td>
									<td className="p-3">
										<span
											className={`px-2 py-1 rounded-xs text-xs poppins-medium ${
												major.status === "enabled"
													? "bg-green-100 text-green-700"
													: "bg-red-100 text-red-700"
											}`}>
											{major.status}
										</span>
									</td>
									<td className="p-3 flex gap-2">
										<button
											onClick={() => handleEdit(major)}
											className="p-2 text-blue-500 hover:bg-blue-100 rounded-xs cursor-pointer"
											title="Edit">
											<AiOutlineEdit size={18} />
										</button>
										<button
											onClick={() => handleDelete(major.major_id, "majors")}
											className="p-2 text-red-500 hover:bg-red-100 rounded-xs cursor-pointer"
											title="Delete">
											<AiOutlineDelete size={18} />
										</button>
									</td>
								</tr>
							))}
							{filteredMajors.length === 0 && (
								<tr>
									<td colSpan={4} className="p-4 text-center text-gray-500">
										{searchTerm ? "No majors match your search" : "No majors found"}
									</td>
								</tr>
							)}
						</tbody>
					</table>
				);

			case "sections":
				const filteredSections = filteredData as Section[];
				return (
					<table className="w-full text-left border-collapse">
						<thead>
							<tr className="bg-gray-100">
								<th className="p-3 poppins-medium text-gray-700">Section Name</th>
								<th className="p-3 poppins-medium text-gray-700">Year Level</th>
								<th className="p-3 poppins-medium text-gray-700">Semester</th>
								<th className="p-3 poppins-medium text-gray-700">Program</th>
								<th className="p-3 poppins-medium text-gray-700">Major</th>
								<th className="p-3 poppins-medium text-gray-700">Status</th>
								<th className="p-3 poppins-medium text-gray-700">Actions</th>
							</tr>
						</thead>
						<tbody>
							{filteredSections.map((section) => (
								<tr key={section.section_id} className="border-b hover:bg-gray-50">
									<td className="p-3 poppins-regular">{section.section_name}</td>
									<td className="p-3 poppins-regular">{section.year_level}</td>
									<td className="p-3 poppins-regular">{section.semestral}</td>
									<td className="p-3 poppins-regular">
										{section.program?.program_abbv || "N/A"}
									</td>
									<td className="p-3 poppins-regular">
										{section.major?.major_abbv || "N/A"}
									</td>
									<td className="p-3">
										<span
											className={`px-2 py-1 rounded-xs text-xs poppins-medium ${
												section.status === "enabled"
													? "bg-green-100 text-green-700"
													: "bg-red-100 text-red-700"
											}`}>
											{section.status}
										</span>
									</td>
									<td className="p-3 flex gap-2">
										<button
											onClick={() => handleEdit(section)}
											className="p-2 text-blue-500 hover:bg-blue-100 rounded-xs cursor-pointer"
											title="Edit">
											<AiOutlineEdit size={18} />
										</button>
										<button
											onClick={() => handleDelete(section.section_id, "sections")}
											className="p-2 text-red-500 hover:bg-red-100 rounded-xs cursor-pointer"
											title="Delete">
											<AiOutlineDelete size={18} />
										</button>
									</td>
								</tr>
							))}
							{filteredSections.length === 0 && (
								<tr>
									<td colSpan={7} className="p-4 text-center text-gray-500">
										{searchTerm ? "No sections match your search" : "No sections found"}
									</td>
								</tr>
							)}
						</tbody>
					</table>
				);

			default:
				return null;
		}
	};

	// Handle form submission
	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		handleSave(formData);
	};

	// Modal form based on active sub-tab
	const renderModalForm = () => {
		switch (activeSubTab) {
			case "departments":
				return (
					<form onSubmit={handleSubmit} className="space-y-4">
						<div>
							<label className="block text-sm poppins-medium text-gray-600 mb-1">
								Department Name *
							</label>
							<input
								type="text"
								value={formData.department_name || ""}
								onChange={(e) =>
									setFormData({ ...formData, department_name: e.target.value })
								}
								className="w-full border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular"
								placeholder="e.g., College of Information Technology"
								required
							/>
						</div>
						<div>
							<label className="block text-sm poppins-medium text-gray-600 mb-1">
								Abbreviation *
							</label>
							<input
								type="text"
								value={formData.department_abbv || ""}
								onChange={(e) =>
									setFormData({ ...formData, department_abbv: e.target.value })
								}
								className="w-full border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular"
								placeholder="e.g., CIT"
								required
							/>
						</div>
						<div>
							<label className="block text-sm poppins-medium text-gray-600 mb-1">
								Department Dean
							</label>
							<input
								type="text"
								value={formData.department_dean || ""}
								onChange={(e) =>
									setFormData({ ...formData, department_dean: e.target.value })
								}
								className="w-full border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular"
								placeholder="e.g., Dr. Juan Dela Cruz"
							/>
							<p className="text-xs text-gray-400 mt-1">
								Enter the name of the department dean (optional)
							</p>
						</div>
						<div>
							<label className="block text-sm poppins-medium text-gray-600 mb-1">Status</label>
							<select
								value={formData.status || "enabled"}
								onChange={(e) => setFormData({ ...formData, status: e.target.value })}
								className="w-full border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular">
								<option value="enabled">Enabled</option>
								<option value="disabled">Disabled</option>
							</select>
						</div>
						<div className="flex justify-end gap-2 pt-4">
							<button
								type="button"
								onClick={() => setShowModal(false)}
								className="px-4 py-2 border border-gray-300 rounded-xs text-gray-600 hover:bg-gray-100 poppins-medium cursor-pointer">
								Cancel
							</button>
							<button
								type="submit"
								className="px-4 py-2 bg-green-500 text-white rounded-xs hover:bg-green-600 poppins-medium cursor-pointer">
								{modalMode === "add" ? "Add Department" : "Save Changes"}
							</button>
						</div>
					</form>
				);

			case "programs":
				return (
					<form onSubmit={handleSubmit} className="space-y-4">
						<div>
							<label className="block text-sm poppins-medium text-gray-600 mb-1">
								Program Name *
							</label>
							<input
								type="text"
								value={formData.program_name || ""}
								onChange={(e) =>
									setFormData({ ...formData, program_name: e.target.value })
								}
								className="w-full border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular"
								placeholder="e.g., Bachelor of Science in Information Technology"
								required
							/>
						</div>
						<div>
							<label className="block text-sm poppins-medium text-gray-600 mb-1">
								Abbreviation *
							</label>
							<input
								type="text"
								value={formData.program_abbv || ""}
								onChange={(e) =>
									setFormData({ ...formData, program_abbv: e.target.value })
								}
								className="w-full border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular"
								placeholder="e.g., BSIT"
								required
							/>
						</div>
						<div>
							<label className="block text-sm poppins-medium text-gray-600 mb-1">
								Department *
							</label>
							<select
								value={formData.department_id || ""}
								onChange={(e) =>
									setFormData({ ...formData, department_id: parseInt(e.target.value) })
								}
								className="w-full border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular"
								required>
								<option value="">Select Department</option>
								{allDepartments.map((dept) => (
									<option key={dept.department_id} value={dept.department_id}>
										{dept.department_name} ({dept.department_abbv})
									</option>
								))}
							</select>
						</div>
						<div>
							<label className="block text-sm poppins-medium text-gray-600 mb-1">Status</label>
							<select
								value={formData.status || "enabled"}
								onChange={(e) => setFormData({ ...formData, status: e.target.value })}
								className="w-full border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular">
								<option value="enabled">Enabled</option>
								<option value="disabled">Disabled</option>
							</select>
						</div>
						<div className="flex justify-end gap-2 pt-4">
							<button
								type="button"
								onClick={() => setShowModal(false)}
								className="px-4 py-2 border border-gray-300 rounded-xs text-gray-600 hover:bg-gray-100 poppins-medium cursor-pointer">
								Cancel
							</button>
							<button
								type="submit"
								className="px-4 py-2 bg-green-500 text-white rounded-xs hover:bg-green-600 poppins-medium cursor-pointer">
								{modalMode === "add" ? "Add Program" : "Save Changes"}
							</button>
						</div>
					</form>
				);

			case "majors":
				return (
					<form onSubmit={handleSubmit} className="space-y-4">
						<div>
							<label className="block text-sm poppins-medium text-gray-600 mb-1">
								Major Name *
							</label>
							<input
								type="text"
								value={formData.major_name || ""}
								onChange={(e) => setFormData({ ...formData, major_name: e.target.value })}
								className="w-full border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular"
								placeholder="e.g., Web Development"
								required
							/>
						</div>
						<div>
							<label className="block text-sm poppins-medium text-gray-600 mb-1">
								Abbreviation *
							</label>
							<input
								type="text"
								value={formData.major_abbv || ""}
								onChange={(e) => setFormData({ ...formData, major_abbv: e.target.value })}
								className="w-full border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular"
								placeholder="e.g., WD"
								required
							/>
						</div>
						<div>
							<label className="block text-sm poppins-medium text-gray-600 mb-1">Status</label>
							<select
								value={formData.status || "enabled"}
								onChange={(e) => setFormData({ ...formData, status: e.target.value })}
								className="w-full border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular">
								<option value="enabled">Enabled</option>
								<option value="disabled">Disabled</option>
							</select>
						</div>
						<div className="flex justify-end gap-2 pt-4">
							<button
								type="button"
								onClick={() => setShowModal(false)}
								className="px-4 py-2 border border-gray-300 rounded-xs text-gray-600 hover:bg-gray-100 poppins-medium cursor-pointer">
								Cancel
							</button>
							<button
								type="submit"
								className="px-4 py-2 bg-green-500 text-white rounded-xs hover:bg-green-600 poppins-medium cursor-pointer">
								{modalMode === "add" ? "Add Major" : "Save Changes"}
							</button>
						</div>
					</form>
				);

			case "sections":
				const sectionNames: string[] = formData.section_names || [""];

				const addSectionField = () => {
					setFormData({ ...formData, section_names: [...sectionNames, ""] });
				};

				const removeSectionField = (index: number) => {
					const newNames = sectionNames.filter((_: string, i: number) => i !== index);
					setFormData({ ...formData, section_names: newNames.length > 0 ? newNames : [""] });
				};

				const updateSectionName = (index: number, value: string) => {
					const newNames = [...sectionNames];
					newNames[index] = value;
					setFormData({ ...formData, section_names: newNames });
				};

				return (
					<form onSubmit={handleSubmit} className="space-y-4">
						<div>
							<div className="flex justify-between items-center mb-2">
								<label className="text-sm poppins-medium text-gray-600">
									{modalMode === "add" ? "Section Name(s) *" : "Section Name *"}
								</label>
								{modalMode === "add" && (
									<button
										type="button"
										onClick={addSectionField}
										className="text-sm text-green-600 hover:text-green-700 poppins-medium cursor-pointer flex items-center gap-1">
										<AiOutlinePlus size={14} /> Add More
									</button>
								)}
							</div>
							{modalMode === "add" ? (
								<div className="space-y-2 max-h-40 overflow-y-auto">
									{sectionNames.map((name: string, index: number) => (
										<div key={index} className="flex gap-2">
											<input
												type="text"
												value={name}
												onChange={(e) => updateSectionName(index, e.target.value)}
												className="flex-1 border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular"
												placeholder={`Section ${index + 1} (e.g., BSIT-3A)`}
												required
											/>
											{sectionNames.length > 1 && (
												<button
													type="button"
													onClick={() => removeSectionField(index)}
													className="p-2 text-red-500 hover:bg-red-100 rounded-xs cursor-pointer">
													<AiOutlineDelete size={18} />
												</button>
											)}
										</div>
									))}
								</div>
							) : (
								<input
									type="text"
									value={formData.section_name || ""}
									onChange={(e) =>
										setFormData({ ...formData, section_name: e.target.value })
									}
									className="w-full border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular"
									placeholder="e.g., BSIT-3A"
									required
								/>
							)}
						</div>
						<div className="grid grid-cols-2 gap-4">
							<div>
								<label className="block text-sm poppins-medium text-gray-600 mb-1">
									Year Level *
								</label>
								<select
									value={formData.year_level || ""}
									onChange={(e) =>
										setFormData({ ...formData, year_level: e.target.value })
									}
									className="w-full border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular"
									required>
									<option value="">Select Year Level</option>
									<option value="1st Year">1st Year</option>
									<option value="2nd Year">2nd Year</option>
									<option value="3rd Year">3rd Year</option>
									<option value="4th Year">4th Year</option>
									<option value="5th Year">5th Year</option>
								</select>
							</div>
							<div>
								<label className="block text-sm poppins-medium text-gray-600 mb-1">
									Semester *
								</label>
								<select
									value={formData.semestral || ""}
									onChange={(e) =>
										setFormData({ ...formData, semestral: e.target.value })
									}
									className="w-full border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular"
									required>
									<option value="">Select Semester</option>
									<option value="1st Semester">1st Semester</option>
									<option value="2nd Semester">2nd Semester</option>
									<option value="Midterm">Midterm</option>
								</select>
							</div>
						</div>
						<div className="grid grid-cols-2 gap-4">
							<div>
								<label className="block text-sm poppins-medium text-gray-600 mb-1">
									Program *
								</label>
								<select
									value={formData.program_id || ""}
									onChange={(e) =>
										setFormData({ ...formData, program_id: parseInt(e.target.value) })
									}
									className="w-full border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular"
									required>
									<option value="">Select Program</option>
									{allPrograms.map((prog) => (
										<option key={prog.program_id} value={prog.program_id}>
											{prog.program_abbv}
										</option>
									))}
								</select>
							</div>
							<div>
								<label className="block text-sm poppins-medium text-gray-600 mb-1">
									Major *
								</label>
								<select
									value={formData.major_id || ""}
									onChange={(e) =>
										setFormData({ ...formData, major_id: parseInt(e.target.value) })
									}
									className="w-full border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular"
									required>
									<option value="">Select Major</option>
									{allMajors.map((major) => (
										<option key={major.major_id} value={major.major_id}>
											{major.major_abbv}
										</option>
									))}
								</select>
							</div>
						</div>
						<div>
							<label className="block text-sm poppins-medium text-gray-600 mb-1">Status</label>
							<select
								value={formData.status || "enabled"}
								onChange={(e) => setFormData({ ...formData, status: e.target.value })}
								className="w-full border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular">
								<option value="enabled">Enabled</option>
								<option value="disabled">Disabled</option>
							</select>
						</div>
						<div className="flex justify-end gap-2 pt-4">
							<button
								type="button"
								onClick={() => setShowModal(false)}
								className="px-4 py-2 border border-gray-300 rounded-xs text-gray-600 hover:bg-gray-100 poppins-medium cursor-pointer">
								Cancel
							</button>
							<button
								type="submit"
								className="px-4 py-2 bg-green-500 text-white rounded-xs hover:bg-green-600 poppins-medium cursor-pointer">
								{modalMode === "add" ? "Add Section(s)" : "Save Changes"}
							</button>
						</div>
					</form>
				);

			default:
				return null;
		}
	};

	// Get placeholder text for search
	const getSearchPlaceholder = () => {
		switch (activeSubTab) {
			case "departments":
				return "Search by name, abbreviation, or dean...";
			case "programs":
				return "Search by name, abbreviation, or department...";
			case "majors":
				return "Search by name or abbreviation...";
			case "sections":
				return "Search by section name, year level, or program...";
			default:
				return "Search...";
		}
	};

	return (
		<div className="space-y-6">
			<div className="flex justify-between items-center">
				<h2 className="text-2xl poppins-semibold text-gray-800">School Management</h2>
			</div>

			{/* Sub-tabs */}
			<div className="flex gap-2 border-b border-gray-200 pb-2">
				{subTabs.map((tab) => (
					<button
						key={tab.id}
						onClick={() => setActiveSubTab(tab.id)}
						className={`flex items-center gap-2 px-4 py-2 rounded-xs text-sm poppins-medium transition cursor-pointer ${
							activeSubTab === tab.id
								? "bg-green-500 text-white"
								: "bg-gray-100 text-gray-600 hover:bg-gray-200"
						}`}>
						{tab.icon} {tab.label}
					</button>
				))}
			</div>

			{/* Search, Filters, and Add button - Unified Design */}
			<div className="bg-gray-50 border border-gray-200 rounded-xs p-4 space-y-3">
				{/* Row 1: Search and Add Button */}
				<div className="flex justify-between items-center gap-4">
					<div className="relative flex-1 max-w-md">
						<FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
						<input
							type="text"
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
							placeholder={getSearchPlaceholder()}
							className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xs focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular bg-white"
						/>
					</div>
					<button
						onClick={handleAdd}
						className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-xs hover:bg-green-600 poppins-medium whitespace-nowrap cursor-pointer">
						<AiOutlinePlus size={18} /> Add{" "}
						{activeSubTab.charAt(0).toUpperCase() + activeSubTab.slice(1, -1)}
					</button>
				</div>

				{/* Row 2: Filters based on active tab */}
				{(activeSubTab === "programs" || activeSubTab === "sections") && (
					<div className="flex flex-wrap items-center gap-3 pt-2 border-t border-gray-200">
						<span className="text-sm poppins-medium text-gray-500">Filter by:</span>

						{/* Programs Tab Filters */}
						{activeSubTab === "programs" && (
							<>
								<select
									value={departmentFilter}
									onChange={(e) => setDepartmentFilter(e.target.value)}
									className="border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular cursor-pointer text-sm bg-white">
									<option value="">All Departments</option>
									{allDepartments.map((dept) => (
										<option key={dept.department_id} value={dept.department_id}>
											{dept.department_abbv} - {dept.department_name}
										</option>
									))}
								</select>
								{departmentFilter && (
									<button
										onClick={() => setDepartmentFilter("")}
										className="text-sm text-red-500 hover:text-red-700 poppins-medium cursor-pointer underline">
										Clear
									</button>
								)}
							</>
						)}

						{/* Sections Tab Filters */}
						{activeSubTab === "sections" && (
							<>
								<select
									value={programFilter}
									onChange={(e) => setProgramFilter(e.target.value)}
									className="border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular cursor-pointer text-sm bg-white">
									<option value="">All Programs</option>
									{allPrograms.map((prog) => (
										<option key={prog.program_id} value={prog.program_id}>
											{prog.program_abbv}
										</option>
									))}
								</select>
								<select
									value={majorFilter}
									onChange={(e) => setMajorFilter(e.target.value)}
									className="border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular cursor-pointer text-sm bg-white">
									<option value="">All Majors</option>
									{allMajors.map((major) => (
										<option key={major.major_id} value={major.major_id}>
											{major.major_abbv} - {major.major_name}
										</option>
									))}
								</select>
								<select
									value={yearLevelFilter}
									onChange={(e) => setYearLevelFilter(e.target.value)}
									className="border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular cursor-pointer text-sm bg-white">
									<option value="">All Year Levels</option>
									<option value="1st Year">1st Year</option>
									<option value="2nd Year">2nd Year</option>
									<option value="3rd Year">3rd Year</option>
									<option value="4th Year">4th Year</option>
								</select>
								<select
									value={semesterFilter}
									onChange={(e) => setSemesterFilter(e.target.value)}
									className="border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular cursor-pointer text-sm bg-white">
									<option value="">All Semesters</option>
									<option value="1st Semester">1st Semester</option>
									<option value="2nd Semester">2nd Semester</option>
									<option value="Summer">Summer</option>
								</select>
								{(programFilter || majorFilter || yearLevelFilter || semesterFilter) && (
									<button
										onClick={() => {
											setProgramFilter("");
											setMajorFilter("");
											setYearLevelFilter("");
											setSemesterFilter("");
										}}
										className="text-sm text-red-500 hover:text-red-700 poppins-medium cursor-pointer underline">
										Clear All
									</button>
								)}
							</>
						)}
					</div>
				)}
			</div>

			{/* Table */}
			<div className="bg-white border border-gray-200 rounded-xs overflow-hidden shadow-sm">
				{renderTable()}
			</div>

			{/* Pagination */}
			{pagination && pagination.totalPages > 0 && (
				<div className="bg-gray-50 border border-gray-200 rounded-xs p-4 flex flex-wrap justify-between items-center gap-4">
					<div className="flex items-center gap-4">
						<span className="text-sm poppins-regular text-gray-600">
							Showing {((currentPage - 1) * itemsPerPage) + 1} to{" "}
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
								<option value="50">50</option>
								<option value="100">100</option>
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
					<div className="bg-white rounded-xs p-6 w-full max-w-md shadow-xl max-h-[90vh] overflow-y-auto">
						<h3 className="text-xl poppins-semibold text-gray-800 mb-4">
							{modalMode === "add" ? "Add" : "Edit"}{" "}
							{activeSubTab.charAt(0).toUpperCase() + activeSubTab.slice(1, -1)}
						</h3>
						{renderModalForm()}
					</div>
				</div>
			)}
		</div>
	);
};

export default SchoolManagementTab;
