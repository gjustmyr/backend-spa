import { ReactNode } from "react";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";

interface Pagination {
	total: number;
	page: number;
	limit: number;
	totalPages: number;
}

interface StandardTableProps {
	loading: boolean;
	data: any[];
	columns: {
		header: string;
		accessor: string | ((row: any) => ReactNode);
		className?: string;
	}[];
	pagination?: Pagination | null;
	currentPage: number;
	itemsPerPage: number;
	onPageChange: (page: number) => void;
	onItemsPerPageChange: (itemsPerPage: number) => void;
	emptyMessage?: string;
	title?: string;
}

export const StandardTable = ({
	loading,
	data,
	columns,
	pagination,
	currentPage,
	itemsPerPage,
	onPageChange,
	onItemsPerPageChange,
	emptyMessage = "No data found",
	title,
}: StandardTableProps) => {
	return (
		<div className="space-y-6">
			{/* Table */}
			<div className="bg-white border border-gray-200 rounded-xs overflow-hidden shadow-sm">
				{title && (
					<div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
						<h4 className="poppins-semibold text-gray-700">{title}</h4>
					</div>
				)}
				<div className="overflow-x-auto">
					<table className="w-full">
						<thead className="bg-gray-50">
							<tr>
								{columns.map((col, idx) => (
									<th
										key={idx}
										className={`px-4 py-3 text-left text-xs poppins-semibold text-gray-600 uppercase tracking-wider ${
											col.className || ""
										}`}>
										{col.header}
									</th>
								))}
							</tr>
						</thead>
						<tbody className="divide-y divide-gray-200">
							{loading ? (
								<tr>
									<td colSpan={columns.length} className="p-8 text-center">
										<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500 mx-auto"></div>
									</td>
								</tr>
							) : data.length === 0 ? (
								<tr>
									<td colSpan={columns.length} className="p-8 text-center text-gray-500 poppins-regular">
										{emptyMessage}
									</td>
								</tr>
							) : (
								data.map((row, rowIdx) => (
									<tr key={rowIdx} className="hover:bg-gray-50">
										{columns.map((col, colIdx) => (
											<td
												key={colIdx}
												className={`px-4 py-3 poppins-regular text-gray-800 ${col.className || ""}`}>
												{typeof col.accessor === "function" ? col.accessor(row) : row[col.accessor]}
											</td>
										))}
									</tr>
								))
							)}
						</tbody>
					</table>
				</div>
			</div>

			{/* Pagination */}
			{pagination && pagination.totalPages > 0 && (
				<div className="bg-gray-50 border border-gray-200 rounded-xs p-4 flex flex-wrap justify-between items-center gap-4">
					<div className="flex items-center gap-4">
						<span className="text-sm poppins-regular text-gray-600">
							Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, pagination.total)} of{" "}
							{pagination.total} entries
						</span>
						<div className="flex items-center gap-2">
							<span className="text-sm poppins-regular text-gray-600">Per page:</span>
							<select
								value={itemsPerPage}
								onChange={(e) => {
									onItemsPerPageChange(parseInt(e.target.value));
									onPageChange(1);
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
							onClick={() => onPageChange(1)}
							disabled={currentPage === 1}
							className={`px-3 py-1 rounded-xs text-sm poppins-medium cursor-pointer ${
								currentPage === 1
									? "bg-gray-200 text-gray-400 cursor-not-allowed"
									: "bg-white border border-gray-300 text-gray-700 hover:bg-gray-100"
							}`}>
							First
						</button>
						<button
							onClick={() => onPageChange(Math.max(currentPage - 1, 1))}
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
										onClick={() => onPageChange(pageNum)}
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
							onClick={() => onPageChange(Math.min(currentPage + 1, pagination.totalPages))}
							disabled={currentPage === pagination.totalPages}
							className={`p-2 rounded-xs cursor-pointer ${
								currentPage === pagination.totalPages
									? "bg-gray-200 text-gray-400 cursor-not-allowed"
									: "bg-white border border-gray-300 text-gray-700 hover:bg-gray-100"
							}`}>
							<FaChevronRight size={12} />
						</button>
						<button
							onClick={() => onPageChange(pagination.totalPages)}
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
		</div>
	);
};

