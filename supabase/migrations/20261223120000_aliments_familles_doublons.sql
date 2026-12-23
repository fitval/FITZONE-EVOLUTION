-- Base d'aliments : familles corrigées et doublons retirés (23/12/2026)
update public.aliments set source='glucides', cat='Légumes' where id=1791450581316;
update public.aliments set source='glucides' where id in (1773243030916,1773243030912,1773243030875,1785829555240,1779654221531,1790687236118);
update public.aliments set source='glucides', cat='Céréales' where id=1783950911553;
update public.aliments set source='glucides', cat='Autres' where id=1790280613608;
update public.aliments set source='proteines' where id in (1773243031032,1773243030928);
update public.aliments set source='glucides' where id=1773243030871;
update public.aliments set source='lipides' where id=1773243030993;
delete from public.aliments where id in (1773243031042,1773243030887,1773243030927);
