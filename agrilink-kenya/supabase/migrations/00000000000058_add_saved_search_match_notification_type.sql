-- D7-001: add saved_search_match to notification_type_enum
-- §5.8.1 R6 (notification channels — saved_search_match type available)

alter type notification_type_enum add value if not exists 'saved_search_match';