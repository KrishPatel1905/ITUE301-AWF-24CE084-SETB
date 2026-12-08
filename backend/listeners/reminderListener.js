const appointmentEvents = require('../events/appointmentEvents');

appointmentEvents.on('appointment-booked', ({ appointmentNo, doctorName, date, timeSlot }) => {
  try {
    const startTs = new Date().toISOString();
    console.log(
      `[REMINDER] start | ${startTs} | Sending SMS for ${appointmentNo} with ${doctorName} on ${date} at ${timeSlot}`
    );

    setTimeout(() => {
      try {
        const doneTs = new Date().toISOString();
        console.log(
          `[REMINDER] done  | ${doneTs} | SMS reminder sent for ${appointmentNo}`
        );
      } catch (innerErr) {
        console.error('[REMINDER] error in async callback:', innerErr.message);
      }
    }, 2000);
  } catch (err) {
    console.error('[REMINDER] error:', err.message);
  }
});
