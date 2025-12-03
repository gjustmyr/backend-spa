module.exports = (sequelize, Sequelize) => {
	const OJTRequirements = sequelize.define(
		"ojt_requirements",
		{
			ojt_requirement_id: {
				type: Sequelize.INTEGER,
				autoIncrement: true,
				primaryKey: true,
			},
			requirement_name: {
				type: Sequelize.STRING,
				allowNull: false,
				unique: true,
			},
			description: {
				type: Sequelize.TEXT,
				allowNull: true,
				comment: "Instructions or details about this requirement",
			},
			document_url: {
				type: Sequelize.STRING,
				allowNull: true,
				comment: "Template file URL for students to download and reference",
			},
			is_submission_required: {
				type: Sequelize.BOOLEAN,
				defaultValue: true,
				allowNull: false,
				comment: "Whether students must submit this requirement for tracking",
			},
			type: {
				type: Sequelize.ENUM("pre-ojt", "post-ojt"),
				allowNull: false,
			},
			status: {
				type: Sequelize.ENUM("active", "expired", "terminated"),
				defaultValue: "active",
				allowNull: false,
			},
		},
		{
			tableName: "ojt_requirements",
			timestamps: true,
		}
	);
	return OJTRequirements;
};
