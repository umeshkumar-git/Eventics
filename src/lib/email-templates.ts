// Email HTML templates

export function eventCreatedEmail(eventTitle: string, eventDate: string, eventTime: string, eventLocation: string) {
  return `
    <!DOCTYPE html>
    <html>
    <body style="font-family: Arial, sans-serif; padding: 20px;">
      <h2>🎉 New Event: ${eventTitle}</h2>
      <p>A new event is now available!</p>
      <div style="background: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
        <p><strong>📅 Date:</strong> ${eventDate}</p>
        <p><strong>🕐 Time:</strong> ${eventTime}</p>
        <p><strong>📍 Location:</strong> ${eventLocation}</p>
      </div>
      <a href="https://eventics.vercel.app/dashboard" style="background: #000; color: #fff; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">View Event</a>
    </body>
    </html>
  `
}

export function eventUpdatedEmail(eventTitle: string, changes: string, eventDate: string, eventTime: string, eventLocation: string) {
  return `
    <!DOCTYPE html>
    <html>
    <body style="font-family: Arial, sans-serif; padding: 20px;">
      <h2>📝 Event Updated: ${eventTitle}</h2>
      <div style="background: #fff3cd; padding: 15px; border-radius: 5px; margin: 20px 0;">
        <p><strong>Changes:</strong> ${changes}</p>
      </div>
      <div style="background: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
        <p><strong>📅 Date:</strong> ${eventDate}</p>
        <p><strong>🕐 Time:</strong> ${eventTime}</p>
        <p><strong>📍 Location:</strong> ${eventLocation}</p>
      </div>
      <a href="https://eventics.vercel.app/dashboard" style="background: #000; color: #fff; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">View Event</a>
    </body>
    </html>
  `
}

export function eventCancelledEmail(eventTitle: string) {
  return `
    <!DOCTYPE html>
    <html>
    <body style="font-family: Arial, sans-serif; padding: 20px;">
      <h2>❌ Event Cancelled: ${eventTitle}</h2>
      <div style="background: #f8d7da; padding: 15px; border-radius: 5px; margin: 20px 0;">
        <p>We're sorry, but this event has been cancelled.</p>
      </div>
      <a href="https://eventics.vercel.app/dashboard" style="background: #000; color: #fff; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Browse Other Events</a>
    </body>
    </html>
  `
}

export function bulkNotificationEmail(title: string, message: string) {
  return `
    <!DOCTYPE html>
    <html>
    <body style="font-family: Arial, sans-serif; padding: 20px;">
      <h2>📢 ${title}</h2>
      <div style="background: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
        <p>${message}</p>
      </div>
      <a href="https://eventics.vercel.app/dashboard" style="background: #000; color: #fff; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Go to Dashboard</a>
    </body>
    </html>
  `
}
