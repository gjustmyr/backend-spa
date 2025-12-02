import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import LoginScreen from "./auth/LoginScreen";
import AlumniRegister from "./auth/AlumniRegister";
import OJTHead from "./features/OJTHead";
import OJTCoordinator from "./features/OJTCoordinator";
import CompanyRepresentative from "./features/CompanyRepresentative";
import StudentTrainee from "./features/StudentTrainee";
import Alumni from "./features/Alumni";
import JobPlacement from "./features/JobPlacement";
import SuperAdmin from "./features/SuperAdmin";
import ProtectedRoute from "./components/ProtectedRoute";
import NotFound from "./components/NotFound";

function App() {
	return (
		<BrowserRouter>
			<Routes>
				<Route path="/" element={<Navigate to="/ojt-head/login" replace />} />
				<Route path="/:path/login" element={<LoginScreen />} />
			<Route path="/alumni/register" element={<AlumniRegister />} />
				<Route
					path="/ojt-head"
					element={
						<ProtectedRoute requiredRole="ojt-head">
							<OJTHead />
						</ProtectedRoute>
					}
				/>
				<Route
					path="/ojt-coordinator"
					element={
						<ProtectedRoute requiredRole="ojt-coordinator">
							<OJTCoordinator />
						</ProtectedRoute>
					}
				/>
			<Route
				path="/company-representative"
				element={
					<ProtectedRoute requiredRole="employer">
						<CompanyRepresentative />
					</ProtectedRoute>
				}
			/>
			<Route
				path="/job-placement"
				element={
					<ProtectedRoute requiredRole="job-placement-head">
						<JobPlacement />
					</ProtectedRoute>
				}
			/>
			<Route
				path="/student-trainee"
				element={
					<ProtectedRoute requiredRole="student-trainee">
						<StudentTrainee />
					</ProtectedRoute>
				}
			/>
			<Route
				path="/alumni"
				element={
					<ProtectedRoute requiredRole="alumni">
						<Alumni />
					</ProtectedRoute>
				}
			/>
			<Route
				path="/super-admin"
				element={
					<ProtectedRoute requiredRole="superadmin">
						<SuperAdmin />
					</ProtectedRoute>
				}
			/>
			{/* 404 Not Found - Catch all unmatched routes */}
			<Route path="*" element={<NotFound />} />
		</Routes>
	</BrowserRouter>
);
}

export default App;
