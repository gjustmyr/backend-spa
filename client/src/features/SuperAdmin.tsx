import { useState } from "react";
import HeaderLayout from "../layouts/HeaderLayout";
import UserBar from "../components/UserBar";

// React Icons
import { FaUniversity, FaUserTie, FaUsers, FaUserGraduate, FaBuilding, FaBriefcase, FaGraduationCap } from "react-icons/fa";
import { AiOutlineUser } from "react-icons/ai";

// Tabs
import SchoolManagementTab from "./super-admin/tabs/SchoolManagementTab";
import OJTHeadTab from "./super-admin/tabs/OJTHeadTab";
import OJTCoordinatorTab from "./super-admin/tabs/OJTCoordinatorTab";
import StudentTraineeTab from "./super-admin/tabs/StudentTraineeTab";
import EmployerTab from "./super-admin/tabs/EmployerTab";
import JobPlacementHeadTab from "./super-admin/tabs/JobPlacementHeadTab";
import AlumniTab from "./super-admin/tabs/AlumniTab";
import ProfileTab from "./super-admin/tabs/ProfileTab";

const SuperAdmin = () => {
	const [activeTab, setActiveTab] = useState("school-management");

	const tabs = [
		{
			id: "school-management",
			label: "School Management",
			icon: <FaUniversity size={20} />,
		},
		{
			id: "ojt-head",
			label: "OJT Head",
			icon: <FaUserTie size={20} />,
		},
		{
			id: "ojt-coordinator",
			label: "OJT Coordinators",
			icon: <FaUsers size={20} />,
		},
		{
			id: "student-trainees",
			label: "Student Trainees",
			icon: <FaUserGraduate size={20} />,
		},
		{
			id: "employers",
			label: "Companies",
			icon: <FaBuilding size={20} />,
		},
		{
			id: "job-placement-head",
			label: "Job Placement Head",
			icon: <FaBriefcase size={20} />,
		},
		{
			id: "alumni",
			label: "Alumni",
			icon: <FaGraduationCap size={20} />,
		},
		{
			id: "profile",
			label: "Profile",
			icon: <AiOutlineUser size={20} />,
		},
	];

	return (
		<section className="super-admin-screen bg-gray-100 min-h-screen">
			<div className="w-4/5 mx-auto bg-white shadow-md rounded-md overflow-hidden">
				<HeaderLayout bannerName={"super-admin"} />

				{/* User Bar with Time and Logout */}
				<UserBar />

				{/* Tabs */}
				<div className="flex justify-start border-b border-gray-200 bg-gray-50 flex-wrap">
					{tabs.map((tab) => (
						<button
							key={tab.id}
							onClick={() => setActiveTab(tab.id)}
							className={`flex items-center gap-2 py-3 px-6 text-sm poppins-medium transition duration-300 cursor-pointer ${
								activeTab === tab.id
									? "border-b-4 border-green-600 text-green-700 bg-white"
									: "text-gray-600 hover:text-green-700 hover:bg-gray-100"
							}`}>
							{tab.icon} {tab.label}
						</button>
					))}
				</div>

				{/* Tab Content */}
				<div className="p-6 bg-white min-h-[400px]">
					{activeTab === "school-management" && <SchoolManagementTab />}
					{activeTab === "ojt-head" && <OJTHeadTab />}
					{activeTab === "ojt-coordinator" && <OJTCoordinatorTab />}
					{activeTab === "student-trainees" && <StudentTraineeTab />}
					{activeTab === "employers" && <EmployerTab />}
					{activeTab === "job-placement-head" && <JobPlacementHeadTab />}
					{activeTab === "alumni" && <AlumniTab />}
					{activeTab === "profile" && <ProfileTab />}
				</div>
			</div>
		</section>
	);
};

export default SuperAdmin;

