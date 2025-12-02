import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import {
	getSuperAdminProfile,
	updateSuperAdminProfile,
	changeSuperAdminPassword,
} from "../../../services/super-admin.service";
import { FaKey, FaEye, FaEyeSlash } from "react-icons/fa";

const ProfileTab = () => {
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [changingPassword, setChangingPassword] = useState(false);
	const [profile, setProfile] = useState<any>(null);
	const [formData, setFormData] = useState({
		first_name: "",
		middle_name: "",
		last_name: "",
		contact_number: "",
	});
	const [passwordData, setPasswordData] = useState({
		current_password: "",
		new_password: "",
		confirm_password: "",
	});
	const [showPasswords, setShowPasswords] = useState({
		current: false,
		new: false,
		confirm: false,
	});

	const fetchProfile = async () => {
		try {
			setLoading(true);
			const data = await getSuperAdminProfile();
			setProfile(data);
			setFormData({
				first_name: data.first_name || "",
				middle_name: data.middle_name || "",
				last_name: data.last_name || "",
				contact_number: data.contact_number || "",
			});
		} catch (error: any) {
			console.error(error);
			Swal.fire({
				icon: "error",
				title: "Error",
				text: error.message || "Failed to load profile",
			});
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		fetchProfile();
	}, []);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		try {
			setSaving(true);
			await updateSuperAdminProfile(formData);
			Swal.fire({
				icon: "success",
				title: "Profile Updated",
				text: "Your profile has been updated successfully.",
				timer: 2000,
				showConfirmButton: false,
			});
			fetchProfile();
		} catch (error: any) {
			console.error(error);
			Swal.fire({
				icon: "error",
				title: "Update Failed",
				text: error.message || "Could not update profile.",
			});
		} finally {
			setSaving(false);
		}
	};

	const handlePasswordChange = async (e: React.FormEvent) => {
		e.preventDefault();

		if (passwordData.new_password !== passwordData.confirm_password) {
			Swal.fire({
				icon: "error",
				title: "Password Mismatch",
				text: "New password and confirm password do not match.",
			});
			return;
		}

		if (passwordData.new_password.length < 8) {
			Swal.fire({
				icon: "error",
				title: "Invalid Password",
				text: "New password must be at least 8 characters long.",
			});
			return;
		}

		try {
			setChangingPassword(true);
			await changeSuperAdminPassword({
				current_password: passwordData.current_password,
				new_password: passwordData.new_password,
			});
			Swal.fire({
				icon: "success",
				title: "Password Changed",
				text: "Your password has been changed successfully.",
				timer: 2000,
				showConfirmButton: false,
			});
			setPasswordData({
				current_password: "",
				new_password: "",
				confirm_password: "",
			});
		} catch (error: any) {
			console.error(error);
			Swal.fire({
				icon: "error",
				title: "Password Change Failed",
				text: error.message || "Could not change password.",
			});
		} finally {
			setChangingPassword(false);
		}
	};

	if (loading) {
		return (
			<div className="flex justify-center items-center py-10">
				<div className="text-gray-500 poppins-regular">Loading profile...</div>
			</div>
		);
	}

	if (!profile) {
		return (
			<div className="text-center py-10 text-gray-500 poppins-regular">
				Unable to load profile details.
			</div>
		);
	}

	return (
		<div className="space-y-6">
			<h2 className="text-2xl poppins-semibold text-gray-800">Super Admin Profile</h2>

			<div className="bg-white border border-gray-200 rounded-xs p-6 shadow-sm space-y-6">
				<div className="flex flex-col md:flex-row md:items-center gap-6">
					<div className="w-32 h-32 rounded-full border-4 border-green-500 overflow-hidden bg-gray-200">
						{profile.user?.profile_picture ? (
							<img
								src={profile.user.profile_picture}
								alt="Profile"
								className="w-full h-full object-cover"
							/>
						) : (
							<div className="w-full h-full flex items-center justify-center text-gray-400 text-4xl poppins-semibold">
								{profile.first_name?.charAt(0).toUpperCase() || "S"}
							</div>
						)}
					</div>
					<div>
						<p className="text-lg poppins-semibold text-gray-800">
							{profile.first_name} {profile.middle_name} {profile.last_name}
						</p>
						<p className="text-sm text-gray-500 poppins-regular">
							{profile.user?.email || "N/A"}
						</p>
						<p className="text-sm text-gray-500 poppins-regular mt-1">
							Contact: {profile.contact_number || "Not specified"}
						</p>
						<span className="inline-block mt-2 px-3 py-1 bg-purple-100 text-purple-700 rounded-xs text-xs poppins-medium">
							Super Admin
						</span>
					</div>
				</div>

				<form onSubmit={handleSubmit} className="space-y-4">
					<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
						<div>
							<label className="block text-sm poppins-medium text-gray-600 mb-1">
								First Name *
							</label>
							<input
								value={formData.first_name}
								onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
								className="w-full border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular"
								required
							/>
						</div>
						<div>
							<label className="block text-sm poppins-medium text-gray-600 mb-1">
								Middle Name
							</label>
							<input
								value={formData.middle_name}
								onChange={(e) => setFormData({ ...formData, middle_name: e.target.value })}
								className="w-full border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular"
							/>
						</div>
						<div>
							<label className="block text-sm poppins-medium text-gray-600 mb-1">
								Last Name *
							</label>
							<input
								value={formData.last_name}
								onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
								className="w-full border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular"
								required
							/>
						</div>
					</div>

					<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
						<div>
							<label className="block text-sm poppins-medium text-gray-600 mb-1">
								Contact Number *
							</label>
							<input
								value={formData.contact_number}
								onChange={(e) =>
									setFormData({ ...formData, contact_number: e.target.value })
								}
								className="w-full border border-gray-300 rounded-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 poppins-regular"
								placeholder="e.g., 09171234567"
								required
							/>
						</div>
						<div>
							<label className="block text-sm poppins-medium text-gray-600 mb-1">
								Email
							</label>
							<p className="text-sm text-gray-700 poppins-regular py-2">
								{profile.user?.email || "N/A"}
							</p>
						</div>
					</div>

					<div className="flex justify-end">
						<button
							type="submit"
							disabled={saving}
							className="px-6 py-3 bg-green-500 text-white rounded-xs poppins-medium hover:bg-green-600 transition disabled:bg-gray-300 cursor-pointer">
							{saving ? "Saving..." : "Save Changes"}
						</button>
					</div>
				</form>
			</div>

			{/* Change Password Section */}
			<div className="bg-white border border-gray-200 rounded-xs p-6 shadow-sm">
				<div className="flex items-center gap-3 mb-4">
					<FaKey className="text-purple-500" size={20} />
					<h3 className="text-xl poppins-semibold text-gray-800">Change Password</h3>
				</div>
				<form onSubmit={handlePasswordChange} className="space-y-4">
					<div>
						<label className="block text-sm poppins-medium text-gray-600 mb-1">
							Current Password *
						</label>
						<div className="relative">
							<input
								type={showPasswords.current ? "text" : "password"}
								value={passwordData.current_password}
								onChange={(e) =>
									setPasswordData({ ...passwordData, current_password: e.target.value })
								}
								className="w-full border border-gray-300 rounded-xs px-3 py-2 pr-10 focus:outline-none focus:ring-2 focus:ring-purple-500 poppins-regular"
								required
							/>
							<button
								type="button"
								onClick={() => setShowPasswords({ ...showPasswords, current: !showPasswords.current })}
								className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer">
								{showPasswords.current ? <FaEyeSlash size={18} /> : <FaEye size={18} />}
							</button>
						</div>
					</div>

					<div>
						<label className="block text-sm poppins-medium text-gray-600 mb-1">
							New Password *
						</label>
						<div className="relative">
							<input
								type={showPasswords.new ? "text" : "password"}
								value={passwordData.new_password}
								onChange={(e) =>
									setPasswordData({ ...passwordData, new_password: e.target.value })
								}
								className="w-full border border-gray-300 rounded-xs px-3 py-2 pr-10 focus:outline-none focus:ring-2 focus:ring-purple-500 poppins-regular"
								required
								minLength={8}
							/>
							<button
								type="button"
								onClick={() => setShowPasswords({ ...showPasswords, new: !showPasswords.new })}
								className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer">
								{showPasswords.new ? <FaEyeSlash size={18} /> : <FaEye size={18} />}
							</button>
						</div>
						<p className="text-xs text-gray-500 poppins-regular mt-1">
							Must be at least 8 characters long
						</p>
					</div>

					<div>
						<label className="block text-sm poppins-medium text-gray-600 mb-1">
							Confirm New Password *
						</label>
						<div className="relative">
							<input
								type={showPasswords.confirm ? "text" : "password"}
								value={passwordData.confirm_password}
								onChange={(e) =>
									setPasswordData({ ...passwordData, confirm_password: e.target.value })
								}
								className="w-full border border-gray-300 rounded-xs px-3 py-2 pr-10 focus:outline-none focus:ring-2 focus:ring-purple-500 poppins-regular"
								required
								minLength={8}
							/>
							<button
								type="button"
								onClick={() => setShowPasswords({ ...showPasswords, confirm: !showPasswords.confirm })}
								className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer">
								{showPasswords.confirm ? <FaEyeSlash size={18} /> : <FaEye size={18} />}
							</button>
						</div>
					</div>

					<div className="flex justify-end">
						<button
							type="submit"
							disabled={changingPassword}
							className="px-6 py-3 bg-purple-500 text-white rounded-xs poppins-medium hover:bg-purple-600 transition disabled:bg-gray-300 cursor-pointer flex items-center gap-2">
							<FaKey size={14} />
							{changingPassword ? "Changing..." : "Change Password"}
						</button>
					</div>
				</form>
			</div>
		</div>
	);
};

export default ProfileTab;

