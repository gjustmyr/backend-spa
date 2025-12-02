const db = require("../models");
const { SuperAdmin, User, Department, Program, Major, Section, OJTHead, OJTCoordinator, StudentTrainee, Employer, JobPlacementHead, Alumni, Industry } = db;
const { Op } = require("sequelize");
const bcrypt = require("bcrypt");
const generatePassword = require("../utils/password.generator");
const { sendAccountCredentials } = require("../utils/email.service");
require("dotenv").config();

// Register a new Super Admin (requires x-api-key header)
exports.register = async (req, res) => {
	try {
		const { first_name, middle_name, last_name, email, contact_number } = req.body;

		// Validate API key from header
		const SUPERADMIN_REGISTRATION_KEY = process.env.SUPERADMIN_REGISTRATION_KEY;
		const apiKey = req.headers["x-api-key"];
		
		if (!SUPERADMIN_REGISTRATION_KEY) {
			return res.status(503).json({ 
				message: "Super Admin registration is not configured" 
			});
		}

		if (!apiKey) {
			return res.status(401).json({ 
				message: "x-api-key header is required" 
			});
		}

		if (apiKey !== SUPERADMIN_REGISTRATION_KEY) {
			return res.status(403).json({ 
				message: "Invalid API key" 
			});
		}

		// Validate input
		if (!first_name || !last_name || !email || !contact_number) {
			return res.status(400).json({ 
				message: "Missing required fields (first_name, last_name, email, contact_number)" 
			});
		}

		// Check if user already exists
		const existingUser = await User.findOne({ where: { email } });
		if (existingUser) {
			return res.status(409).json({ message: "Email already exists" });
		}

		const plainPassword = generatePassword();
		const hashedPassword = await bcrypt.hash(plainPassword, 10);

		const user = await User.create({
			email,
			password: hashedPassword,
			role: "superadmin",
			is_password_reset: false,
			status: "enabled",
		});

		const superAdmin = await SuperAdmin.create({
			first_name,
			middle_name: middle_name || null,
			last_name,
			contact_number,
			user_id: user.user_id,
			status: "enabled",
		});

		// Send email with credentials
		try {
			const fullName = `${first_name}${middle_name ? ` ${middle_name}` : ""} ${last_name}`.trim();
			await sendAccountCredentials({
				recipient: email,
				name: fullName,
				role: "Super Admin",
				email: email,
				password: plainPassword,
				senderName: "SPARTRACK System",
			});
		} catch (emailError) {
			console.error("Failed to send email:", emailError);
			// Don't fail the request if email fails, but log it
		}

		return res.status(201).json({
			message: "Super Admin registered successfully",
			data: {
				user: {
					user_id: user.user_id,
					email: user.email,
					role: user.role,
				},
				super_admin: superAdmin,
			},
		});
	} catch (error) {
		console.error(error);
		return res.status(500).json({
			message: "Error registering Super Admin",
			error: error.message,
		});
	}
};

// Get current Super Admin profile
exports.getProfile = async (req, res) => {
	try {
		const superAdmin = await SuperAdmin.findOne({
			where: { user_id: req.user.user_id },
			include: [
				{
					model: User,
					attributes: ["user_id", "email", "role", "profile_picture", "status"],
				},
			],
		});

		if (!superAdmin) {
			return res.status(404).json({ message: "Super Admin not found" });
		}

		return res.status(200).json({
			message: "Profile retrieved successfully",
			data: superAdmin,
		});
	} catch (error) {
		console.error(error);
		return res.status(500).json({
			message: "Error retrieving profile",
			error: error.message,
		});
	}
};

// Update Super Admin profile
exports.updateProfile = async (req, res) => {
	try {
		const { first_name, middle_name, last_name, contact_number } = req.body;

		const superAdmin = await SuperAdmin.findOne({
			where: { user_id: req.user.user_id },
		});

		if (!superAdmin) {
			return res.status(404).json({ message: "Super Admin not found" });
		}

		// Update fields if provided
		if (first_name) superAdmin.first_name = first_name;
		if (middle_name !== undefined) superAdmin.middle_name = middle_name || null;
		if (last_name) superAdmin.last_name = last_name;
		if (contact_number !== undefined) superAdmin.contact_number = contact_number || null;

		await superAdmin.save();

		// Fetch updated profile with user info
		const updatedProfile = await SuperAdmin.findOne({
			where: { user_id: req.user.user_id },
			include: [
				{
					model: User,
					attributes: ["user_id", "email", "role", "profile_picture", "status"],
				},
			],
		});

		return res.status(200).json({
			message: "Profile updated successfully",
			data: updatedProfile,
		});
	} catch (error) {
		console.error(error);
		return res.status(500).json({
			message: "Error updating profile",
			error: error.message,
		});
	}
};

// Change Super Admin password
exports.changePassword = async (req, res) => {
	try {
		const user_id = req.user.user_id;
		const { current_password, new_password } = req.body;

		if (!current_password || !new_password) {
			return res.status(400).json({
				message: "Current password and new password are required",
			});
		}

		if (new_password.length < 8) {
			return res.status(400).json({
				message: "New password must be at least 8 characters long",
			});
		}

		const user = await User.findByPk(user_id);
		if (!user) {
			return res.status(404).json({ message: "User not found" });
		}

		// Verify current password
		const isValidPassword = await bcrypt.compare(current_password, user.password);
		if (!isValidPassword) {
			return res.status(401).json({
				message: "Current password is incorrect",
			});
		}

		// Hash new password
		const hashedPassword = await bcrypt.hash(new_password, 10);

		// Update password
		await User.update(
			{ password: hashedPassword, is_password_reset: false },
			{ where: { user_id } }
		);

		return res.status(200).json({
			message: "Password changed successfully",
		});
	} catch (error) {
		console.error(error);
		return res.status(500).json({
			message: "Error changing password",
			error: error.message,
		});
	}
};

// ==================== SCHOOL MANAGEMENT ====================

// --- DEPARTMENTS ---
exports.getDepartments = async (req, res) => {
	try {
		const { search, page = 1, limit = 10, all } = req.query;
		
		// Build where clause for search
		const whereClause = {};
		if (search) {
			whereClause[Op.or] = [
				{ department_name: { [Op.iLike]: `%${search}%` } },
				{ department_abbv: { [Op.iLike]: `%${search}%` } },
				{ department_dean: { [Op.iLike]: `%${search}%` } },
			];
		}

		// If all=true, return all records (for dropdowns)
		if (all === "true") {
			const departments = await Department.findAll({
				where: whereClause,
				order: [["department_name", "ASC"]],
			});
			return res.status(200).json({ data: departments });
		}

		// Pagination
		const offset = (parseInt(page) - 1) * parseInt(limit);
		const { count, rows: departments } = await Department.findAndCountAll({
			where: whereClause,
			order: [["department_name", "ASC"]],
			limit: parseInt(limit),
			offset: offset,
		});

		return res.status(200).json({
			data: departments,
			pagination: {
				total: count,
				page: parseInt(page),
				limit: parseInt(limit),
				totalPages: Math.ceil(count / parseInt(limit)),
			},
		});
	} catch (error) {
		console.error(error);
		return res.status(500).json({ message: "Error fetching departments", error: error.message });
	}
};

exports.createDepartment = async (req, res) => {
	try {
		const { department_name, department_abbv, department_dean, status } = req.body;
		if (!department_name || !department_abbv) {
			return res.status(400).json({ message: "Department name and abbreviation are required" });
		}
		const department = await Department.create({
			department_name,
			department_abbv,
			department_dean: department_dean || null,
			status: status || "enabled",
		});
		return res.status(201).json({ message: "Department created successfully", data: department });
	} catch (error) {
		console.error(error);
		return res.status(500).json({ message: "Error creating department", error: error.message });
	}
};

exports.updateDepartment = async (req, res) => {
	try {
		const { id } = req.params;
		const { department_name, department_abbv, department_dean, status } = req.body;
		const department = await Department.findByPk(id);
		if (!department) {
			return res.status(404).json({ message: "Department not found" });
		}
		if (department_name) department.department_name = department_name;
		if (department_abbv) department.department_abbv = department_abbv;
		if (department_dean !== undefined) department.department_dean = department_dean;
		if (status) department.status = status;
		await department.save();
		return res.status(200).json({ message: "Department updated successfully", data: department });
	} catch (error) {
		console.error(error);
		return res.status(500).json({ message: "Error updating department", error: error.message });
	}
};

exports.deleteDepartment = async (req, res) => {
	try {
		const { id } = req.params;
		const department = await Department.findByPk(id);
		if (!department) {
			return res.status(404).json({ message: "Department not found" });
		}
		await department.destroy();
		return res.status(200).json({ message: "Department deleted successfully" });
	} catch (error) {
		console.error(error);
		return res.status(500).json({ message: "Error deleting department", error: error.message });
	}
};

// --- PROGRAMS ---
exports.getPrograms = async (req, res) => {
	try {
		const { search, department_id, page = 1, limit = 10, all } = req.query;
		
		// Build where clause
		const whereClause = {};
		if (search) {
			whereClause[Op.or] = [
				{ program_name: { [Op.iLike]: `%${search}%` } },
				{ program_abbv: { [Op.iLike]: `%${search}%` } },
			];
		}
		if (department_id) {
			whereClause.department_id = department_id;
		}

		// If all=true, return all records (for dropdowns)
		if (all === "true") {
			const programs = await Program.findAll({
				where: whereClause,
				include: [{ model: Department, attributes: ["department_id", "department_name", "department_abbv"] }],
				order: [["program_name", "ASC"]],
			});
			return res.status(200).json({ data: programs });
		}

		// Pagination
		const offset = (parseInt(page) - 1) * parseInt(limit);
		const { count, rows: programs } = await Program.findAndCountAll({
			where: whereClause,
			include: [{ model: Department, attributes: ["department_id", "department_name", "department_abbv"] }],
			order: [["program_name", "ASC"]],
			limit: parseInt(limit),
			offset: offset,
		});

		return res.status(200).json({
			data: programs,
			pagination: {
				total: count,
				page: parseInt(page),
				limit: parseInt(limit),
				totalPages: Math.ceil(count / parseInt(limit)),
			},
		});
	} catch (error) {
		console.error(error);
		return res.status(500).json({ message: "Error fetching programs", error: error.message });
	}
};

exports.createProgram = async (req, res) => {
	try {
		const { program_name, program_abbv, department_id, status } = req.body;
		if (!program_name || !program_abbv || !department_id) {
			return res.status(400).json({ message: "Program name, abbreviation, and department are required" });
		}
		const program = await Program.create({
			program_name,
			program_abbv,
			department_id,
			status: status || "enabled",
		});
		return res.status(201).json({ message: "Program created successfully", data: program });
	} catch (error) {
		console.error(error);
		return res.status(500).json({ message: "Error creating program", error: error.message });
	}
};

exports.updateProgram = async (req, res) => {
	try {
		const { id } = req.params;
		const { program_name, program_abbv, department_id, status } = req.body;
		const program = await Program.findByPk(id);
		if (!program) {
			return res.status(404).json({ message: "Program not found" });
		}
		if (program_name) program.program_name = program_name;
		if (program_abbv) program.program_abbv = program_abbv;
		if (department_id) program.department_id = department_id;
		if (status) program.status = status;
		await program.save();
		return res.status(200).json({ message: "Program updated successfully", data: program });
	} catch (error) {
		console.error(error);
		return res.status(500).json({ message: "Error updating program", error: error.message });
	}
};

exports.deleteProgram = async (req, res) => {
	try {
		const { id } = req.params;
		const program = await Program.findByPk(id);
		if (!program) {
			return res.status(404).json({ message: "Program not found" });
		}
		await program.destroy();
		return res.status(200).json({ message: "Program deleted successfully" });
	} catch (error) {
		console.error(error);
		return res.status(500).json({ message: "Error deleting program", error: error.message });
	}
};

// --- MAJORS ---
exports.getMajors = async (req, res) => {
	try {
		const { search, page = 1, limit = 10, all } = req.query;
		
		// Build where clause for search
		const whereClause = {};
		if (search) {
			whereClause[Op.or] = [
				{ major_name: { [Op.iLike]: `%${search}%` } },
				{ major_abbv: { [Op.iLike]: `%${search}%` } },
			];
		}

		// If all=true, return all records (for dropdowns)
		if (all === "true") {
			const majors = await Major.findAll({
				where: whereClause,
				order: [["major_name", "ASC"]],
			});
			return res.status(200).json({ data: majors });
		}

		// Pagination
		const offset = (parseInt(page) - 1) * parseInt(limit);
		const { count, rows: majors } = await Major.findAndCountAll({
			where: whereClause,
			order: [["major_name", "ASC"]],
			limit: parseInt(limit),
			offset: offset,
		});

		return res.status(200).json({
			data: majors,
			pagination: {
				total: count,
				page: parseInt(page),
				limit: parseInt(limit),
				totalPages: Math.ceil(count / parseInt(limit)),
			},
		});
	} catch (error) {
		console.error(error);
		return res.status(500).json({ message: "Error fetching majors", error: error.message });
	}
};

exports.createMajor = async (req, res) => {
	try {
		const { major_name, major_abbv, status } = req.body;
		if (!major_name || !major_abbv) {
			return res.status(400).json({ message: "Major name and abbreviation are required" });
		}
		const major = await Major.create({
			major_name,
			major_abbv,
			status: status || "enabled",
		});
		return res.status(201).json({ message: "Major created successfully", data: major });
	} catch (error) {
		console.error(error);
		return res.status(500).json({ message: "Error creating major", error: error.message });
	}
};

exports.updateMajor = async (req, res) => {
	try {
		const { id } = req.params;
		const { major_name, major_abbv, status } = req.body;
		const major = await Major.findByPk(id);
		if (!major) {
			return res.status(404).json({ message: "Major not found" });
		}
		if (major_name) major.major_name = major_name;
		if (major_abbv) major.major_abbv = major_abbv;
		if (status) major.status = status;
		await major.save();
		return res.status(200).json({ message: "Major updated successfully", data: major });
	} catch (error) {
		console.error(error);
		return res.status(500).json({ message: "Error updating major", error: error.message });
	}
};

exports.deleteMajor = async (req, res) => {
	try {
		const { id } = req.params;
		const major = await Major.findByPk(id);
		if (!major) {
			return res.status(404).json({ message: "Major not found" });
		}
		await major.destroy();
		return res.status(200).json({ message: "Major deleted successfully" });
	} catch (error) {
		console.error(error);
		return res.status(500).json({ message: "Error deleting major", error: error.message });
	}
};

// --- SECTIONS ---
exports.getSections = async (req, res) => {
	try {
		const { search, program_id, major_id, year_level, semestral, page = 1, limit = 10, all } = req.query;
		
		// Build where clause
		const whereClause = {};
		if (search) {
			whereClause[Op.or] = [
				{ section_name: { [Op.iLike]: `%${search}%` } },
			];
		}
		if (program_id) {
			whereClause.program_id = program_id;
		}
		if (major_id) {
			whereClause.major_id = major_id;
		}
		if (year_level) {
			whereClause.year_level = year_level;
		}
		if (semestral) {
			whereClause.semestral = semestral;
		}

		// If all=true, return all records (for dropdowns)
		if (all === "true") {
			const sections = await Section.findAll({
				where: whereClause,
				include: [
					{ model: Program, attributes: ["program_id", "program_name", "program_abbv"] },
					{ model: Major, attributes: ["major_id", "major_name", "major_abbv"] },
				],
				order: [["section_name", "ASC"]],
			});
			return res.status(200).json({ data: sections });
		}

		// Pagination
		const offset = (parseInt(page) - 1) * parseInt(limit);
		const { count, rows: sections } = await Section.findAndCountAll({
			where: whereClause,
			include: [
				{ model: Program, attributes: ["program_id", "program_name", "program_abbv"] },
				{ model: Major, attributes: ["major_id", "major_name", "major_abbv"] },
			],
			order: [["section_name", "ASC"]],
			limit: parseInt(limit),
			offset: offset,
		});

		return res.status(200).json({
			data: sections,
			pagination: {
				total: count,
				page: parseInt(page),
				limit: parseInt(limit),
				totalPages: Math.ceil(count / parseInt(limit)),
			},
		});
	} catch (error) {
		console.error(error);
		return res.status(500).json({ message: "Error fetching sections", error: error.message });
	}
};

exports.createSection = async (req, res) => {
	try {
		const { section_name, year_level, semestral, program_id, major_id, status } = req.body;
		if (!section_name || !year_level || !semestral || !program_id || !major_id) {
			return res.status(400).json({ message: "All fields are required" });
		}
		const section = await Section.create({
			section_name,
			year_level,
			semestral,
			program_id,
			major_id,
			status: status || "enabled",
		});
		return res.status(201).json({ message: "Section created successfully", data: section });
	} catch (error) {
		console.error(error);
		return res.status(500).json({ message: "Error creating section", error: error.message });
	}
};

exports.updateSection = async (req, res) => {
	try {
		const { id } = req.params;
		const { section_name, year_level, semestral, program_id, major_id, status } = req.body;
		const section = await Section.findByPk(id);
		if (!section) {
			return res.status(404).json({ message: "Section not found" });
		}
		if (section_name) section.section_name = section_name;
		if (year_level) section.year_level = year_level;
		if (semestral) section.semestral = semestral;
		if (program_id) section.program_id = program_id;
		if (major_id) section.major_id = major_id;
		if (status) section.status = status;
		await section.save();
		return res.status(200).json({ message: "Section updated successfully", data: section });
	} catch (error) {
		console.error(error);
		return res.status(500).json({ message: "Error updating section", error: error.message });
	}
};

exports.deleteSection = async (req, res) => {
	try {
		const { id } = req.params;
		const section = await Section.findByPk(id);
		if (!section) {
			return res.status(404).json({ message: "Section not found" });
		}
		await section.destroy();
		return res.status(200).json({ message: "Section deleted successfully" });
	} catch (error) {
		console.error(error);
		return res.status(500).json({ message: "Error deleting section", error: error.message });
	}
};

// ==================== OJT HEAD MANAGEMENT ====================

// Get current OJT Head (only one active at a time)
exports.getOJTHead = async (req, res) => {
	try {
		const ojtHead = await OJTHead.findOne({
			where: { status: "enabled" },
			include: [
				{
					model: User,
					attributes: ["user_id", "email", "role", "status"],
				},
			],
		});

		return res.status(200).json({
			data: ojtHead,
			message: ojtHead ? "OJT Head found" : "No active OJT Head assigned",
		});
	} catch (error) {
		console.error(error);
		return res.status(500).json({ message: "Error fetching OJT Head", error: error.message });
	}
};

// Get all OJT Heads (including disabled ones)
exports.getAllOJTHeads = async (req, res) => {
	try {
		const { search, page = 1, limit = 10, all } = req.query;

		// Build where clause
		const whereClause = {};
		if (search) {
			whereClause[Op.or] = [
				{ first_name: { [Op.iLike]: `%${search}%` } },
				{ last_name: { [Op.iLike]: `%${search}%` } },
			];
		}

		// If all=true, return all records
		if (all === "true") {
			const ojtHeads = await OJTHead.findAll({
				where: whereClause,
				include: [
					{
						model: User,
						attributes: ["user_id", "email", "role", "status"],
					},
				],
				order: [["status", "ASC"], ["createdAt", "DESC"]],
			});
			return res.status(200).json({ data: ojtHeads });
		}

		// Pagination
		const offset = (parseInt(page) - 1) * parseInt(limit);
		const { count, rows: ojtHeads } = await OJTHead.findAndCountAll({
			where: whereClause,
			include: [
				{
					model: User,
					attributes: ["user_id", "email", "role", "status"],
				},
			],
			order: [["status", "ASC"], ["createdAt", "DESC"]],
			limit: parseInt(limit),
			offset: offset,
		});

		return res.status(200).json({
			data: ojtHeads,
			pagination: {
				total: count,
				page: parseInt(page),
				limit: parseInt(limit),
				totalPages: Math.ceil(count / parseInt(limit)),
			},
		});
	} catch (error) {
		console.error(error);
		return res.status(500).json({ message: "Error fetching OJT Heads", error: error.message });
	}
};

// Create/Assign new OJT Head (disables any existing active one)
exports.createOJTHead = async (req, res) => {
	try {
		const { first_name, middle_name, last_name, email, contact_number, office_location, office_hours } = req.body;

		// Validate input
		if (!first_name || !last_name || !email) {
			return res.status(400).json({
				message: "Missing required fields (first_name, last_name, email)",
			});
		}

		// Check if email already exists
		const existingUser = await User.findOne({ where: { email } });
		if (existingUser) {
			return res.status(409).json({ message: "Email already exists" });
		}

		// Disable all existing active OJT Heads
		await OJTHead.update(
			{ status: "disabled" },
			{ where: { status: "enabled" } }
		);

		// Also disable the user accounts of previous OJT Heads
		const previousOjtHeads = await OJTHead.findAll({
			where: { status: "disabled" },
		});
		for (const head of previousOjtHeads) {
			await User.update(
				{ status: "disabled" },
				{ where: { user_id: head.user_id, role: "ojt-head" } }
			);
		}

		// Generate password and create user
		const plainPassword = generatePassword();
		const hashedPassword = await bcrypt.hash(plainPassword, 10);

		const user = await User.create({
			email,
			password: hashedPassword,
			role: "ojt-head",
			is_password_reset: false,
			status: "enabled",
		});

		// Create new OJT Head
		const ojtHead = await OJTHead.create({
			first_name,
			middle_name: middle_name || null,
			last_name,
			contact_number: contact_number || null,
			office_location: office_location || null,
			office_hours: office_hours || null,
			user_id: user.user_id,
			status: "enabled",
		});

		// Send email with credentials
		try {
			const fullName = `${first_name}${middle_name ? ` ${middle_name}` : ""} ${last_name}`.trim();
			await sendAccountCredentials({
				recipient: email,
				name: fullName,
				role: "OJT Head",
				email: email,
				password: plainPassword,
				senderName: "SPARTRACK System",
			});
		} catch (emailError) {
			console.error("Failed to send email:", emailError);
		}

		return res.status(201).json({
			message: "OJT Head assigned successfully. Previous OJT Head (if any) has been disabled.",
			data: {
				user: {
					user_id: user.user_id,
					email: user.email,
					role: user.role,
				},
				ojt_head: ojtHead,
			},
		});
	} catch (error) {
		console.error(error);
		return res.status(500).json({
			message: "Error creating OJT Head",
			error: error.message,
		});
	}
};

// Update OJT Head profile
exports.updateOJTHead = async (req, res) => {
	try {
		const { id } = req.params;
		const { first_name, middle_name, last_name, contact_number, office_location, office_hours } = req.body;

		const ojtHead = await OJTHead.findByPk(id);
		if (!ojtHead) {
			return res.status(404).json({ message: "OJT Head not found" });
		}

		// Update fields
		if (first_name) ojtHead.first_name = first_name;
		if (middle_name !== undefined) ojtHead.middle_name = middle_name || null;
		if (last_name) ojtHead.last_name = last_name;
		if (contact_number !== undefined) ojtHead.contact_number = contact_number || null;
		if (office_location !== undefined) ojtHead.office_location = office_location || null;
		if (office_hours !== undefined) ojtHead.office_hours = office_hours || null;

		await ojtHead.save();

		// Fetch updated with user info
		const updatedOJTHead = await OJTHead.findByPk(id, {
			include: [
				{
					model: User,
					attributes: ["user_id", "email", "role", "status"],
				},
			],
		});

		return res.status(200).json({
			message: "OJT Head updated successfully",
			data: updatedOJTHead,
		});
	} catch (error) {
		console.error(error);
		return res.status(500).json({
			message: "Error updating OJT Head",
			error: error.message,
		});
	}
};

// Reactivate a disabled OJT Head (disables the current active one)
exports.reactivateOJTHead = async (req, res) => {
	try {
		const { id } = req.params;

		// Find the OJT Head to reactivate
		const ojtHeadToActivate = await OJTHead.findByPk(id, {
			include: [{ model: User }],
		});

		if (!ojtHeadToActivate) {
			return res.status(404).json({ message: "OJT Head not found" });
		}

		if (ojtHeadToActivate.status === "enabled") {
			return res.status(400).json({ message: "This OJT Head is already active" });
		}

		// Disable all existing active OJT Heads
		const currentActiveHeads = await OJTHead.findAll({
			where: { status: "enabled" },
		});

		for (const head of currentActiveHeads) {
			head.status = "disabled";
			await head.save();
			await User.update(
				{ status: "disabled" },
				{ where: { user_id: head.user_id } }
			);
		}

		// Reactivate the selected OJT Head
		ojtHeadToActivate.status = "enabled";
		await ojtHeadToActivate.save();

		// Reactivate the user account
		await User.update(
			{ status: "enabled" },
			{ where: { user_id: ojtHeadToActivate.user_id } }
		);

		return res.status(200).json({
			message: "OJT Head reactivated successfully. Previous active OJT Head has been disabled.",
			data: ojtHeadToActivate,
		});
	} catch (error) {
		console.error(error);
		return res.status(500).json({
			message: "Error reactivating OJT Head",
			error: error.message,
		});
	}
};

// Disable an OJT Head
exports.disableOJTHead = async (req, res) => {
	try {
		const { id } = req.params;

		const ojtHead = await OJTHead.findByPk(id);
		if (!ojtHead) {
			return res.status(404).json({ message: "OJT Head not found" });
		}

		if (ojtHead.status === "disabled") {
			return res.status(400).json({ message: "This OJT Head is already disabled" });
		}

		ojtHead.status = "disabled";
		await ojtHead.save();

		// Disable the user account
		await User.update(
			{ status: "disabled" },
			{ where: { user_id: ojtHead.user_id } }
		);

		return res.status(200).json({
			message: "OJT Head disabled successfully",
			data: ojtHead,
		});
	} catch (error) {
		console.error(error);
		return res.status(500).json({
			message: "Error disabling OJT Head",
			error: error.message,
		});
	}
};

// Reset OJT Head password
exports.resetOJTHeadPassword = async (req, res) => {
	try {
		const { id } = req.params;

		// Find the OJT Head
		const ojtHead = await OJTHead.findByPk(id, {
			include: [{ model: User }],
		});

		if (!ojtHead) {
			return res.status(404).json({ message: "OJT Head not found" });
		}

		// Generate new password
		const plainPassword = generatePassword();
		const hashedPassword = await bcrypt.hash(plainPassword, 10);

		// Update user password and set password reset flag
		await User.update(
			{
				password: hashedPassword,
				is_password_reset: false,
			},
			{ where: { user_id: ojtHead.user_id } }
		);

		// Send email with new credentials
		try {
			const fullName = `${ojtHead.first_name}${ojtHead.middle_name ? ` ${ojtHead.middle_name}` : ""} ${ojtHead.last_name}`.trim();
			await sendAccountCredentials({
				recipient: ojtHead.user.email,
				name: fullName,
				role: "OJT Head",
				email: ojtHead.user.email,
				password: plainPassword,
				senderName: "SPARTRACK System",
			});
		} catch (emailError) {
			console.error("Failed to send email:", emailError);
			// Still return success but with a warning
			return res.status(200).json({
				message: "Password reset successfully, but failed to send email. New password: " + plainPassword,
				emailSent: false,
				newPassword: plainPassword,
			});
		}

		return res.status(200).json({
			message: "Password reset successfully. New credentials have been sent via email.",
			emailSent: true,
		});
	} catch (error) {
		console.error(error);
		return res.status(500).json({
			message: "Error resetting password",
			error: error.message,
		});
	}
};

// ==================== OJT COORDINATOR MANAGEMENT ====================

// Get all OJT Coordinators (with pagination and filtering)
exports.getAllOJTCoordinators = async (req, res) => {
	try {
		const { search, department_id, ojt_head_id, page = 1, limit = 10, all } = req.query;

		// Build where clause
		const whereClause = {};
		if (search) {
			whereClause[Op.or] = [
				{ first_name: { [Op.iLike]: `%${search}%` } },
				{ last_name: { [Op.iLike]: `%${search}%` } },
			];
		}
		if (department_id) {
			whereClause.department_id = department_id;
		}
		if (ojt_head_id) {
			whereClause.ojt_head_id = ojt_head_id;
		}

		// If all=true, return all records (for dropdowns)
		if (all === "true") {
			const coordinators = await OJTCoordinator.findAll({
				where: whereClause,
				include: [
					{ model: User, attributes: ["user_id", "email", "role", "status"] },
					{ model: Department, attributes: ["department_id", "department_name", "department_abbv"] },
					{ model: OJTHead, attributes: ["ojt_head_id", "first_name", "last_name"] },
				],
				order: [["status", "ASC"], ["createdAt", "DESC"]],
			});
			return res.status(200).json({ data: coordinators });
		}

		// Pagination
		const offset = (parseInt(page) - 1) * parseInt(limit);
		const { count, rows: coordinators } = await OJTCoordinator.findAndCountAll({
			where: whereClause,
			include: [
				{ model: User, attributes: ["user_id", "email", "role", "status"] },
				{ model: Department, attributes: ["department_id", "department_name", "department_abbv"] },
				{ model: OJTHead, attributes: ["ojt_head_id", "first_name", "last_name"] },
			],
			order: [["status", "ASC"], ["createdAt", "DESC"]],
			limit: parseInt(limit),
			offset: offset,
		});

		return res.status(200).json({
			data: coordinators,
			pagination: {
				total: count,
				page: parseInt(page),
				limit: parseInt(limit),
				totalPages: Math.ceil(count / parseInt(limit)),
			},
		});
	} catch (error) {
		console.error(error);
		return res.status(500).json({ message: "Error fetching OJT Coordinators", error: error.message });
	}
};

// Create OJT Coordinator
exports.createOJTCoordinator = async (req, res) => {
	try {
		const { first_name, middle_name, last_name, email, department_id, ojt_head_id } = req.body;

		// Validate input
		if (!first_name || !last_name || !email || !department_id) {
			return res.status(400).json({
				message: "Missing required fields (first_name, last_name, email, department_id)",
			});
		}

		// Get OJT Head ID - use provided or get active one
		let finalOjtHeadId = ojt_head_id;
		if (!finalOjtHeadId) {
			const activeOJTHead = await OJTHead.findOne({ where: { status: "enabled" } });
			if (!activeOJTHead) {
				return res.status(400).json({
					message: "No active OJT Head found. Please assign an OJT Head first or specify ojt_head_id.",
				});
			}
			finalOjtHeadId = activeOJTHead.ojt_head_id;
		}

		// Verify OJT Head exists
		const ojtHead = await OJTHead.findByPk(finalOjtHeadId);
		if (!ojtHead) {
			return res.status(404).json({ message: "OJT Head not found" });
		}

		// Verify Department exists
		const department = await Department.findByPk(department_id);
		if (!department) {
			return res.status(404).json({ message: "Department not found" });
		}

		// Check if email already exists
		const existingUser = await User.findOne({ where: { email } });
		if (existingUser) {
			return res.status(409).json({ message: "Email already exists" });
		}

		// Generate password and create user
		const plainPassword = generatePassword();
		const hashedPassword = await bcrypt.hash(plainPassword, 10);

		const user = await User.create({
			email,
			password: hashedPassword,
			role: "ojt-coordinator",
			is_password_reset: false,
			status: "enabled",
		});

		// Create OJT Coordinator
		const coordinator = await OJTCoordinator.create({
			first_name,
			middle_name: middle_name || null,
			last_name,
			user_id: user.user_id,
			ojt_head_id: finalOjtHeadId,
			department_id,
			status: "enabled",
		});

		// Send email with credentials
		try {
			const fullName = `${first_name}${middle_name ? ` ${middle_name}` : ""} ${last_name}`.trim();
			await sendAccountCredentials({
				recipient: email,
				name: fullName,
				role: "OJT Coordinator",
				email: email,
				password: plainPassword,
				senderName: "SPARTRACK System",
			});
		} catch (emailError) {
			console.error("Failed to send email:", emailError);
		}

		return res.status(201).json({
			message: "OJT Coordinator created successfully. Credentials sent via email.",
			data: coordinator,
		});
	} catch (error) {
		console.error(error);
		return res.status(500).json({
			message: "Error creating OJT Coordinator",
			error: error.message,
		});
	}
};

// Update OJT Coordinator
exports.updateOJTCoordinator = async (req, res) => {
	try {
		const { id } = req.params;
		const { first_name, middle_name, last_name, department_id, ojt_head_id } = req.body;

		const coordinator = await OJTCoordinator.findByPk(id);
		if (!coordinator) {
			return res.status(404).json({ message: "OJT Coordinator not found" });
		}

		// Update fields
		if (first_name) coordinator.first_name = first_name;
		if (middle_name !== undefined) coordinator.middle_name = middle_name || null;
		if (last_name) coordinator.last_name = last_name;
		if (department_id) {
			const department = await Department.findByPk(department_id);
			if (!department) {
				return res.status(404).json({ message: "Department not found" });
			}
			coordinator.department_id = department_id;
		}
		if (ojt_head_id) {
			const ojtHead = await OJTHead.findByPk(ojt_head_id);
			if (!ojtHead) {
				return res.status(404).json({ message: "OJT Head not found" });
			}
			coordinator.ojt_head_id = ojt_head_id;
		}

		await coordinator.save();

		// Fetch updated with relations
		const updatedCoordinator = await OJTCoordinator.findByPk(id, {
			include: [
				{ model: User, attributes: ["user_id", "email", "role", "status"] },
				{ model: Department, attributes: ["department_id", "department_name", "department_abbv"] },
				{ model: OJTHead, attributes: ["ojt_head_id", "first_name", "last_name"] },
			],
		});

		return res.status(200).json({
			message: "OJT Coordinator updated successfully",
			data: updatedCoordinator,
		});
	} catch (error) {
		console.error(error);
		return res.status(500).json({
			message: "Error updating OJT Coordinator",
			error: error.message,
		});
	}
};

// Disable/Enable OJT Coordinator
exports.toggleOJTCoordinatorStatus = async (req, res) => {
	try {
		const { id } = req.params;

		const coordinator = await OJTCoordinator.findByPk(id, {
			include: [{ model: User }],
		});
		if (!coordinator) {
			return res.status(404).json({ message: "OJT Coordinator not found" });
		}

		const newStatus = coordinator.status === "enabled" ? "disabled" : "enabled";
		coordinator.status = newStatus;
		await coordinator.save();

		// Update user status
		await User.update(
			{ status: newStatus },
			{ where: { user_id: coordinator.user_id } }
		);

		return res.status(200).json({
			message: `OJT Coordinator ${newStatus} successfully`,
			data: coordinator,
		});
	} catch (error) {
		console.error(error);
		return res.status(500).json({
			message: "Error toggling OJT Coordinator status",
			error: error.message,
		});
	}
};

// Reset OJT Coordinator password
exports.resetOJTCoordinatorPassword = async (req, res) => {
	try {
		const { id } = req.params;

		const coordinator = await OJTCoordinator.findByPk(id, {
			include: [{ model: User }],
		});

		if (!coordinator) {
			return res.status(404).json({ message: "OJT Coordinator not found" });
		}

		// Generate new password
		const plainPassword = generatePassword();
		const hashedPassword = await bcrypt.hash(plainPassword, 10);

		// Update user password
		await User.update(
			{
				password: hashedPassword,
				is_password_reset: false,
			},
			{ where: { user_id: coordinator.user_id } }
		);

		// Send email with new credentials
		try {
			const fullName = `${coordinator.first_name}${coordinator.middle_name ? ` ${coordinator.middle_name}` : ""} ${coordinator.last_name}`.trim();
			await sendAccountCredentials({
				recipient: coordinator.user.email,
				name: fullName,
				role: "OJT Coordinator",
				email: coordinator.user.email,
				password: plainPassword,
				senderName: "SPARTRACK System",
			});
		} catch (emailError) {
			console.error("Failed to send email:", emailError);
			return res.status(200).json({
				message: "Password reset successfully, but failed to send email. New password: " + plainPassword,
				emailSent: false,
				newPassword: plainPassword,
			});
		}

		return res.status(200).json({
			message: "Password reset successfully. New credentials have been sent via email.",
			emailSent: true,
		});
	} catch (error) {
		console.error(error);
		return res.status(500).json({
			message: "Error resetting password",
			error: error.message,
		});
	}
};


// ==================== STUDENT TRAINEE MANAGEMENT ====================

// Get all Student Trainees (with pagination and filtering)
exports.getAllStudentTrainees = async (req, res) => {
	try {
		const { search, page = 1, limit = 10, all } = req.query;

		// Build where clause
		const whereClause = {};
		if (search) {
			whereClause[Op.or] = [
				{ first_name: { [Op.iLike]: `%${search}%` } },
				{ last_name: { [Op.iLike]: `%${search}%` } },
			];
		}

		// If all=true, return all records
		if (all === "true") {
			const trainees = await StudentTrainee.findAll({
				where: whereClause,
				include: [{ model: User, attributes: ["user_id", "email", "role", "status"] }],
				order: [["status", "ASC"], ["createdAt", "DESC"]],
			});
			return res.status(200).json({ data: trainees });
		}

		// Pagination
		const offset = (parseInt(page) - 1) * parseInt(limit);
		const { count, rows: trainees } = await StudentTrainee.findAndCountAll({
			where: whereClause,
			include: [{ model: User, attributes: ["user_id", "email", "role", "status"] }],
			order: [["status", "ASC"], ["createdAt", "DESC"]],
			limit: parseInt(limit),
			offset: offset,
		});

		return res.status(200).json({
			data: trainees,
			pagination: {
				total: count,
				page: parseInt(page),
				limit: parseInt(limit),
				totalPages: Math.ceil(count / parseInt(limit)),
			},
		});
	} catch (error) {
		console.error(error);
		return res.status(500).json({ message: "Error fetching Student Trainees", error: error.message });
	}
};

// Toggle Student Trainee status
exports.toggleStudentTraineeStatus = async (req, res) => {
	try {
		const { id } = req.params;

		const trainee = await StudentTrainee.findByPk(id, { include: [{ model: User }] });
		if (!trainee) {
			return res.status(404).json({ message: "Student Trainee not found" });
		}

		const newStatus = trainee.status === "enabled" ? "disabled" : "enabled";
		trainee.status = newStatus;
		await trainee.save();

		await User.update({ status: newStatus }, { where: { user_id: trainee.user_id } });

		return res.status(200).json({
			message: `Student Trainee ${newStatus} successfully`,
			data: trainee,
		});
	} catch (error) {
		console.error(error);
		return res.status(500).json({
			message: "Error toggling Student Trainee status",
			error: error.message,
		});
	}
};

// Reset Student Trainee password
exports.resetStudentTraineePassword = async (req, res) => {
	try {
		const { id } = req.params;

		const trainee = await StudentTrainee.findByPk(id, { include: [{ model: User }] });
		if (!trainee) {
			return res.status(404).json({ message: "Student Trainee not found" });
		}

		const plainPassword = generatePassword();
		const hashedPassword = await bcrypt.hash(plainPassword, 10);

		await User.update(
			{ password: hashedPassword, is_password_reset: false },
			{ where: { user_id: trainee.user_id } }
		);

		try {
			const fullName = `${trainee.first_name}${trainee.middle_name ? ` ${trainee.middle_name}` : ""} ${trainee.last_name}`.trim();
			await sendAccountCredentials({
				recipient: trainee.user.email,
				name: fullName,
				role: "Student Trainee",
				email: trainee.user.email,
				password: plainPassword,
				senderName: "SPARTRACK System",
			});
			return res.status(200).json({
				message: "Password reset successfully. New credentials have been sent via email.",
				emailSent: true,
			});
		} catch (emailError) {
			console.error("Failed to send email:", emailError);
			return res.status(200).json({
				message: "Password reset successfully, but failed to send email. New password: " + plainPassword,
				emailSent: false,
				newPassword: plainPassword,
			});
		}
	} catch (error) {
		console.error(error);
		return res.status(500).json({
			message: "Error resetting password",
			error: error.message,
		});
	}
};

// ==================== EMPLOYER (COMPANY) MANAGEMENT ====================

// Get all Employers (with pagination and filtering)
exports.getAllEmployers = async (req, res) => {
	try {
		const { search, industry_id, page = 1, limit = 10, all } = req.query;

		// Build where clause
		const whereClause = {};
		if (search) {
			whereClause[Op.or] = [
				{ company_name: { [Op.iLike]: `%${search}%` } },
				{ contact_person: { [Op.iLike]: `%${search}%` } },
			];
		}
		if (industry_id) {
			whereClause.industry_id = industry_id;
		}

		// If all=true, return all records
		if (all === "true") {
			const employers = await Employer.findAll({
				where: whereClause,
				include: [
					{ model: User, attributes: ["user_id", "email", "role", "status"] },
					{ model: Industry, attributes: ["industry_id", "industry_name"] },
				],
				order: [["status", "ASC"], ["createdAt", "DESC"]],
			});
			return res.status(200).json({ data: employers });
		}

		// Pagination
		const offset = (parseInt(page) - 1) * parseInt(limit);
		const { count, rows: employers } = await Employer.findAndCountAll({
			where: whereClause,
			include: [
				{ model: User, attributes: ["user_id", "email", "role", "status"] },
				{ model: Industry, attributes: ["industry_id", "industry_name"] },
			],
			order: [["status", "ASC"], ["createdAt", "DESC"]],
			limit: parseInt(limit),
			offset: offset,
		});

		return res.status(200).json({
			data: employers,
			pagination: {
				total: count,
				page: parseInt(page),
				limit: parseInt(limit),
				totalPages: Math.ceil(count / parseInt(limit)),
			},
		});
	} catch (error) {
		console.error(error);
		return res.status(500).json({ message: "Error fetching Employers", error: error.message });
	}
};

// Toggle Employer status
exports.toggleEmployerStatus = async (req, res) => {
	try {
		const { id } = req.params;

		const employer = await Employer.findByPk(id, { include: [{ model: User }] });
		if (!employer) {
			return res.status(404).json({ message: "Employer not found" });
		}

		const newStatus = employer.status === "enabled" ? "disabled" : "enabled";
		employer.status = newStatus;
		await employer.save();

		await User.update({ status: newStatus }, { where: { user_id: employer.user_id } });

		return res.status(200).json({
			message: `Employer ${newStatus} successfully`,
			data: employer,
		});
	} catch (error) {
		console.error(error);
		return res.status(500).json({
			message: "Error toggling Employer status",
			error: error.message,
		});
	}
};

// Reset Employer password
exports.resetEmployerPassword = async (req, res) => {
	try {
		const { id } = req.params;

		const employer = await Employer.findByPk(id, { include: [{ model: User }] });
		if (!employer) {
			return res.status(404).json({ message: "Employer not found" });
		}

		const plainPassword = generatePassword();
		const hashedPassword = await bcrypt.hash(plainPassword, 10);

		await User.update(
			{ password: hashedPassword, is_password_reset: false },
			{ where: { user_id: employer.user_id } }
		);

		try {
			await sendAccountCredentials({
				recipient: employer.user.email,
				name: employer.company_name,
				role: "Employer",
				email: employer.user.email,
				password: plainPassword,
				senderName: "SPARTRACK System",
			});
			return res.status(200).json({
				message: "Password reset successfully. New credentials have been sent via email.",
				emailSent: true,
			});
		} catch (emailError) {
			console.error("Failed to send email:", emailError);
			return res.status(200).json({
				message: "Password reset successfully, but failed to send email. New password: " + plainPassword,
				emailSent: false,
				newPassword: plainPassword,
			});
		}
	} catch (error) {
		console.error(error);
		return res.status(500).json({
			message: "Error resetting password",
			error: error.message,
		});
	}
};

// ==================== JOB PLACEMENT HEAD MANAGEMENT ====================

// Get all Job Placement Heads (with pagination and filtering)
exports.getAllJobPlacementHeads = async (req, res) => {
	try {
		const { search, page = 1, limit = 10, all } = req.query;

		// Build where clause
		const whereClause = {};
		if (search) {
			whereClause[Op.or] = [
				{ first_name: { [Op.iLike]: `%${search}%` } },
				{ last_name: { [Op.iLike]: `%${search}%` } },
			];
		}

		// If all=true, return all records
		if (all === "true") {
			const heads = await JobPlacementHead.findAll({
				where: whereClause,
				include: [{ model: User, attributes: ["user_id", "email", "role", "status"] }],
				order: [["status", "ASC"], ["createdAt", "DESC"]],
			});
			return res.status(200).json({ data: heads });
		}

		// Pagination
		const offset = (parseInt(page) - 1) * parseInt(limit);
		const { count, rows: heads } = await JobPlacementHead.findAndCountAll({
			where: whereClause,
			include: [{ model: User, attributes: ["user_id", "email", "role", "status"] }],
			order: [["status", "ASC"], ["createdAt", "DESC"]],
			limit: parseInt(limit),
			offset: offset,
		});

		return res.status(200).json({
			data: heads,
			pagination: {
				total: count,
				page: parseInt(page),
				limit: parseInt(limit),
				totalPages: Math.ceil(count / parseInt(limit)),
			},
		});
	} catch (error) {
		console.error(error);
		return res.status(500).json({ message: "Error fetching Job Placement Heads", error: error.message });
	}
};

// Toggle Job Placement Head status
exports.toggleJobPlacementHeadStatus = async (req, res) => {
	try {
		const { id } = req.params;

		const head = await JobPlacementHead.findByPk(id, { include: [{ model: User }] });
		if (!head) {
			return res.status(404).json({ message: "Job Placement Head not found" });
		}

		const newStatus = head.status === "enabled" ? "disabled" : "enabled";
		head.status = newStatus;
		await head.save();

		await User.update({ status: newStatus }, { where: { user_id: head.user_id } });

		return res.status(200).json({
			message: `Job Placement Head ${newStatus} successfully`,
			data: head,
		});
	} catch (error) {
		console.error(error);
		return res.status(500).json({
			message: "Error toggling Job Placement Head status",
			error: error.message,
		});
	}
};

// Reset Job Placement Head password
exports.resetJobPlacementHeadPassword = async (req, res) => {
	try {
		const { id } = req.params;

		const head = await JobPlacementHead.findByPk(id, { include: [{ model: User }] });
		if (!head) {
			return res.status(404).json({ message: "Job Placement Head not found" });
		}

		const plainPassword = generatePassword();
		const hashedPassword = await bcrypt.hash(plainPassword, 10);

		await User.update(
			{ password: hashedPassword, is_password_reset: false },
			{ where: { user_id: head.user_id } }
		);

		try {
			const fullName = `${head.first_name}${head.middle_name ? ` ${head.middle_name}` : ""} ${head.last_name}`.trim();
			await sendAccountCredentials({
				recipient: head.user.email,
				name: fullName,
				role: "Job Placement Head",
				email: head.user.email,
				password: plainPassword,
				senderName: "SPARTRACK System",
			});
			return res.status(200).json({
				message: "Password reset successfully. New credentials have been sent via email.",
				emailSent: true,
			});
		} catch (emailError) {
			console.error("Failed to send email:", emailError);
			return res.status(200).json({
				message: "Password reset successfully, but failed to send email. New password: " + plainPassword,
				emailSent: false,
				newPassword: plainPassword,
			});
		}
	} catch (error) {
		console.error(error);
		return res.status(500).json({
			message: "Error resetting password",
			error: error.message,
		});
	}
};

// ==================== ALUMNI MANAGEMENT ====================

// Get all Alumni (with pagination and filtering)
exports.getAllAlumni = async (req, res) => {
	try {
		const { search, page = 1, limit = 10, all } = req.query;

		// Build where clause
		const whereClause = {};
		if (search) {
			whereClause[Op.or] = [
				{ first_name: { [Op.iLike]: `%${search}%` } },
				{ last_name: { [Op.iLike]: `%${search}%` } },
				{ company_name: { [Op.iLike]: `%${search}%` } },
			];
		}

		// If all=true, return all records
		if (all === "true") {
			const alumni = await Alumni.findAll({
				where: whereClause,
				include: [{ model: User, attributes: ["user_id", "email", "role", "status"] }],
				order: [["createdAt", "DESC"]],
			});
			return res.status(200).json({ data: alumni });
		}

		// Pagination
		const offset = (parseInt(page) - 1) * parseInt(limit);
		const { count, rows: alumni } = await Alumni.findAndCountAll({
			where: whereClause,
			include: [{ model: User, attributes: ["user_id", "email", "role", "status"] }],
			order: [["createdAt", "DESC"]],
			limit: parseInt(limit),
			offset: offset,
		});

		return res.status(200).json({
			data: alumni,
			pagination: {
				total: count,
				page: parseInt(page),
				limit: parseInt(limit),
				totalPages: Math.ceil(count / parseInt(limit)),
			},
		});
	} catch (error) {
		console.error(error);
		return res.status(500).json({ message: "Error fetching Alumni", error: error.message });
	}
};

// Toggle Alumni status (via User)
exports.toggleAlumniStatus = async (req, res) => {
	try {
		const { id } = req.params;

		const alumni = await Alumni.findByPk(id, { include: [{ model: User }] });
		if (!alumni) {
			return res.status(404).json({ message: "Alumni not found" });
		}

		const newStatus = alumni.user.status === "enabled" ? "disabled" : "enabled";
		await User.update({ status: newStatus }, { where: { user_id: alumni.user_id } });

		// Refresh alumni data
		const updatedAlumni = await Alumni.findByPk(id, { include: [{ model: User }] });

		return res.status(200).json({
			message: `Alumni ${newStatus} successfully`,
			data: updatedAlumni,
		});
	} catch (error) {
		console.error(error);
		return res.status(500).json({
			message: "Error toggling Alumni status",
			error: error.message,
		});
	}
};

// Reset Alumni password
exports.resetAlumniPassword = async (req, res) => {
	try {
		const { id } = req.params;

		const alumni = await Alumni.findByPk(id, { include: [{ model: User }] });
		if (!alumni) {
			return res.status(404).json({ message: "Alumni not found" });
		}

		const plainPassword = generatePassword();
		const hashedPassword = await bcrypt.hash(plainPassword, 10);

		await User.update(
			{ password: hashedPassword, is_password_reset: false },
			{ where: { user_id: alumni.user_id } }
		);

		try {
			const fullName = `${alumni.first_name}${alumni.middle_name ? ` ${alumni.middle_name}` : ""} ${alumni.last_name}`.trim();
			await sendAccountCredentials({
				recipient: alumni.user.email,
				name: fullName,
				role: "Alumni",
				email: alumni.user.email,
				password: plainPassword,
				senderName: "SPARTRACK System",
			});
			return res.status(200).json({
				message: "Password reset successfully. New credentials have been sent via email.",
				emailSent: true,
			});
		} catch (emailError) {
			console.error("Failed to send email:", emailError);
			return res.status(200).json({
				message: "Password reset successfully, but failed to send email. New password: " + plainPassword,
				emailSent: false,
				newPassword: plainPassword,
			});
		}
	} catch (error) {
		console.error(error);
		return res.status(500).json({
			message: "Error resetting password",
			error: error.message,
		});
	}
};
