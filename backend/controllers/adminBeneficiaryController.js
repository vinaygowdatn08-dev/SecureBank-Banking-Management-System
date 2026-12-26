import * as adminBeneficiaryService from '../services/adminBeneficiaryService.js';
import asyncHandler from '../utils/asyncHandler.js';

export const list = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    ...await adminBeneficiaryService.listBeneficiaries(req.admin, req.query, req)
  });
});

export const get = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    beneficiary: await adminBeneficiaryService.getBeneficiary(req.admin, req.params.id, req)
  });
});
