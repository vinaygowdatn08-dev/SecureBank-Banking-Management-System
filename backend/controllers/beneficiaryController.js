import * as beneficiaryService from '../services/beneficiaryService.js';
import asyncHandler from '../utils/asyncHandler.js';

export const create = asyncHandler(async (req, res) => {
  const beneficiary = await beneficiaryService.addBeneficiary(req.user._id, req.body);
  res.status(201).json({ success: true, beneficiary });
});

export const list = asyncHandler(async (req, res) => {
  res.json({ success: true, beneficiaries: await beneficiaryService.listBeneficiaries(req.user._id) });
});

export const update = asyncHandler(async (req, res) => {
  const beneficiary = await beneficiaryService.updateBeneficiary(req.user._id, req.params.id, req.body);
  res.json({ success: true, beneficiary });
});

export const remove = asyncHandler(async (req, res) => {
  await beneficiaryService.deleteBeneficiary(req.user._id, req.params.id);
  res.json({ success: true, message: 'Beneficiary deleted.' });
});
