export default function EmergencyEventLog({ events = [] }) {
  return (
    <div className="info-panel emergency-log-panel">
      <h3>EMERGENCY EVENT LOG</h3>
      <p>SYSTEM ALERT HISTORY</p>

      <div className="event-log-list">
        {events.length === 0 ? (
          <div className="event-log-empty">
            <span className="event-status-normal">●</span>
            NO EMERGENCY EVENTS RECORDED
            <p>System is monitoring orbital activity.</p>
          </div>
        ) : (
          events.map((event) => (
            <div className="event-log-entry" key={event.id}>
              <div className="event-log-heading">
                <strong
                  className={
                    event.level === "HIGH"
                      ? "event-status-high"
                      : "event-status-normal"
                  }
                >
                  ● {event.type}
                </strong>
                <span>{event.time}</span>
              </div>

              <p>{event.details}</p>
            </div>
          ))
        )}
      </div>

      <div className="event-log-footer">
        SHOWING LATEST {Math.min(events.length, 30)} EVENTS
      </div>
    </div>
  );
}