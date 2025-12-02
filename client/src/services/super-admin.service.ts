const API_URL = "http://localhost:3000/api/super-admin";

const getAuthHeaders = () => {
	const token = localStorage.getItem("authToken");
	return {
		Authorization: `Bearer ${token}`,
		"Content-Type": "application/json",
	};
};

export const getSuperAdminProfile = async () => {
	try {
		const response = await fetch(`${API_URL}/profile`, {
			headers: getAuthHeaders(),
		});
		if (!response.ok) {
			const error = await response.json();
			throw new Error(error.message || "Failed to fetch profile");
		}
		const result = await response.json();
		return result.data;
	} catch (error) {
		console.error("Error fetching super admin profile:", error);
		throw error;
	}
};

export const updateSuperAdminProfile = async (data: {
	first_name?: string;
	middle_name?: string;
	last_name?: string;
	contact_number?: string;
}) => {
	try {
		const response = await fetch(`${API_URL}/profile`, {
			method: "PUT",
			headers: getAuthHeaders(),
			body: JSON.stringify(data),
		});
		if (!response.ok) {
			const error = await response.json();
			throw new Error(error.message || "Failed to update profile");
		}
		const result = await response.json();
		return result.data;
	} catch (error) {
		console.error("Error updating super admin profile:", error);
		throw error;
	}
};

export const changeSuperAdminPassword = async (data: {
	current_password: string;
	new_password: string;
}) => {
	try {
		const response = await fetch(`${API_URL}/change-password`, {
			method: "PUT",
			headers: getAuthHeaders(),
			body: JSON.stringify(data),
		});
		if (!response.ok) {
			const error = await response.json();
			throw new Error(error.message || "Failed to change password");
		}
		const result = await response.json();
		return result;
	} catch (error) {
		console.error("Error changing password:", error);
		throw error;
	}
};

