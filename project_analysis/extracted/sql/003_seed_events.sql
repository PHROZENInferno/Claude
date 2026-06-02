USE bcdropcontrol;
INSERT IGNORE INTO active_events (event_key,event_name,event_type,starts_ms,ends_ms,mode,payload_json,is_active) VALUES
('inferno_weekend_001','Inferno Weekend','highscore_event',1777593600000,1777852799000,'arcade',JSON_OBJECT('scoreMultiplier',1.25,'shopCta','budcatcher','rewardBadge','BADGE_EVENT_001'),1);
