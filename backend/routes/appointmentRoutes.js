const express = require('express');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const appointmentEvents = require('../events/appointmentEvents');

const router = express.Router();

const STATUS_FLOW = ['booked', 'checked-in', 'in-consultation', 'completed'];

function toUtcMidnight(dateInput) {
  const d = new Date(dateInput);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function generateAppointmentNo() {
  const ts = Date.now().toString().slice(-6);
  const rand = Math.floor(100 + Math.random() * 900);
  return `MS${ts}${rand}`;
}

// POST /api/v1/appointments (Patient)
router.post(
  '/',
  authGuard,
  authorize('patient'),
  validateAppointment,
  async (req, res, next) => {
    try {
      const { doctorId, date, timeSlot, visitType = 'in-person' } = req.body;

      const doctor = await Doctor.findById(doctorId);
      if (!doctor || !doctor.isAvailable) {
        return res.status(400).json({
          success: false,
          message: 'Selected doctor does not exist or is currently unavailable',
        });
      }

      const normalizedDate = toUtcMidnight(date);

      const clash = await Appointment.findOne({
        doctorId,
        date: normalizedDate,
        timeSlot,
        status: { $ne: 'cancelled' },
      });

      if (clash) {
        return res.status(409).json({
          success: false,
          message: 'This doctor and time slot are already booked',
        });
      }

      // Compute fee on the server, ignoring any fee sent by the client
      const fee =
        visitType === 'video'
          ? Math.round(doctor.consultationFee * 0.8)
          : doctor.consultationFee;

      const appointmentNo = generateAppointmentNo();

      const appointment = await Appointment.create({
        appointmentNo,
        patientId: req.user.id,
        doctorId,
        date: normalizedDate,
        timeSlot,
        visitType,
        fee,
        status: 'booked',
      });

      // Emit event asynchronously without blocking the 201 response
      appointmentEvents.emit('appointment-booked', {
        appointmentNo: appointment.appointmentNo,
        doctorName: doctor.name,
        date: normalizedDate.toISOString().split('T')[0],
        timeSlot: appointment.timeSlot,
      });

      return res.status(201).json({
        success: true,
        appointment,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/v1/appointments (Doctor - list all appointments)
router.get('/', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    const appointments = await Appointment.find()
      .sort({ date: -1 })
      .populate('patientId', 'name phone')
      .populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/v1/appointments/my (Patient)
router.get('/my', authGuard, authorize('patient'), async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1 })
      .populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/v1/appointments/:id/cancel (Owner or Doctor)
router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    const isDoctor = req.user.role === 'doctor';
    if (!isDoctor && appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own appointments',
      });
    }

    if (isDoctor) {
      if (appointment.status === 'completed' || appointment.status === 'cancelled') {
        return res.status(400).json({
          success: false,
          message: `Cannot cancel an appointment with status "${appointment.status}"`,
        });
      }
    } else if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: 'Only appointments with status "booked" can be cancelled',
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();

    return res.status(200).json({
      success: true,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/v1/appointments/:id/status (Doctor only, forward-only)
router.patch(
  '/:id/status',
  authGuard,
  authorize('doctor'),
  async (req, res, next) => {
    try {
      const { status: nextStatus } = req.body;
      const appointment = await Appointment.findById(req.params.id);
      if (!appointment) {
        return res.status(404).json({
          success: false,
          message: 'Appointment not found',
        });
      }

      const currentIdx = STATUS_FLOW.indexOf(appointment.status);
      const nextIdx = STATUS_FLOW.indexOf(nextStatus);

      if (currentIdx === -1 || nextIdx !== currentIdx + 1) {
        return res.status(400).json({
          success: false,
          message: `Invalid status transition from "${appointment.status}" to "${nextStatus}". Must move forward one step at a time.`,
        });
      }

      appointment.status = nextStatus;
      await appointment.save();

      return res.status(200).json({
        success: true,
        appointment,
      });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
