const departmentService = require(
  "../services/department.service"
);

const createDepartment = async (req, res, next) => {
  try {
    const department = await departmentService.createDepartment(
      req.params.organizationId,
      req.body,
      req.auth.userId
    );

    return res.status(201).json({
      success: true,
      message: "Department created successfully.",
      data: department,
    });
  } catch (error) {
    next(error);
  }
};

const getDepartments = async (req, res, next) => {
  try {
    const result = await departmentService.getDepartments(
      req.params.organizationId,
      req.validatedQuery
    );

    return res.status(200).json({
      success: true,
      message: "Departments retrieved successfully.",
      data: result.items,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

const getDepartmentById = async (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      message: "Department retrieved successfully.",
      data: req.authorizedResource,
    });
  } catch (error) {
    next(error);
  }
};

const updateDepartment = async (req, res, next) => {
  try {
    const department = await departmentService.updateDepartment(
      req.params.organizationId,
      req.params.departmentId,
      req.body,
      req.auth.userId
    );

    return res.status(200).json({
      success: true,
      message: "Department updated successfully.",
      data: department,
    });
  } catch (error) {
    next(error);
  }
};

const updateDepartmentStatus = async (req, res, next) => {
  try {
    const department =
      await departmentService.updateDepartmentStatus(
        req.params.organizationId,
        req.params.departmentId,
        req.body.status,
        req.auth.userId
      );

    return res.status(200).json({
      success: true,
      message: "Department status updated successfully.",
      data: department,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createDepartment,
  getDepartments,
  getDepartmentById,
  updateDepartment,
  updateDepartmentStatus,
};