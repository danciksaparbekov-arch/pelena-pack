# Пелена — зеркало сборки

Частная сборка Minecraft (NeoForge 1.21.1) для круга друзей. Этот репозиторий — только раздача:
дерево [packwiz](https://packwiz.infra.link/) (`pack.toml`, конфиги, квесты) и файлы модов в релизе `files`.
Моды принадлежат их авторам (почти все — с Modrinth). Содержимое обновляется скриптом публикации, вручную не править.

## Установка

1. Скачать [Pelena-setup.mrpack](https://github.com/danciksaparbekov-arch/pelena-pack/releases/download/files/Pelena-setup.mrpack).
2. Открыть в Modrinth App или AstralRinth (Добавить сборку → Из файла).
3. Настройки сборки → Запуск → Хуки → «Перед запуском»: `cmd /c pelena-update.bat`
4. «Играть». Дальше моды обновляются сами перед каждым запуском.