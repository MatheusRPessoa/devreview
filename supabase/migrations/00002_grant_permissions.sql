-- Permissões temporárias de desenvolvimento para roles anon e authenticated
GRANT ALL ON TABLE review_rules TO anon, authenticated;
GRANT ALL ON TABLE teams TO anon, authenticated;
GRANT ALL ON TABLE review_history TO anon, authenticated;
GRANT ALL ON TABLE adrs TO anon, authenticated;
