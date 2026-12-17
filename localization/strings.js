/**
 * Replaces placeholders in a string with corresponding values from the params object.
 *
 * Placeholders are defined using curly braces, e.g. `{key}`.
 * If a key is not found in params, the placeholder remains unchanged.
 *
 * @param {string} str - The string containing placeholders to interpolate.
 * @param {Object} [params={}] - An object containing key-value pairs for interpolation.
 * @returns {string} The interpolated string with placeholders replaced by their values.
 */
function interpolate(str, params = {}) {
    return str.replace(/{(\w+)}/g, (_, key) => params[key] ?? `{${key}}`);
}

module.exports = {
    en: {
        DISCONNECT_BOT_FROM_THE_VOICE_CHANNEL:
            "Disconnects bot from the voice channel.",
        IM_NOT_CONNECTED_TO_A_VOICE_CHANNEL:
            "I'm not connected to a voice channel.",
        BYE: "Bye!",
        MAKE_BOT_JOIN_TO_THE_VOICE_CHANNEL_YOU_ARE_IN:
            "Make bot join to the voice channel you are in.",
        YOU_NEED_TO_BE_IN_A_VOICE_CHANNEL_TO_USE_THIS_COMMAND:
            "You need to be in a voice channel to use this command!",
        I_AM_ALREADY_CONNECTED_TO_A_VOICE_CHANNEL:
            "I am already connected to a voice channel!",
        I_AM_ALREADY_CONNECTING_TO_A_VOICE_CHANNEL:
            "I am already connecting to a voice channel!",
        JOINED_TO_THE_VOICE_CHANNEL_XYZ:
            "Joined to the voice channel: {channel}",
        WE_ARE_SCHEDULED: "We are scheduled...",
        PLAY_RANDOM_SOUND: "Play random sound.",
        PLAY_ONE_OF_AVAILABLE_SOUNDS: "Play one of available sounds.",
        IDENTIFIER: "identifier",
        IDENTIFIER_DESCRIPTION: "Name identifier of sound.",
        REFRESH_SOUND_IDS: "Refresh sound IDs.",
        SOUND_IDS_REFRESHED_LOADED_N_SOUNDS:
            "Sound IDs refreshed, loaded {n} sounds.",
        FAILED_TO_REFRESH_SOUND_IDS: "Failed to refresh sound IDs.",
        LATEST_SOUNDS: "Latest {n} sounds:",
        GET_SOUNDBOARD_FILTERED_BY_MATCHING_TEXT:
            "Get soundboard filtered by matching text.",
        QUERY: "query",
        QUERY_DESCRIPTION: "Search query for soundboard.",
        NO_SOUNDS_MATCHING_YOUR_QUERY: "No sounds found matching your query.",
        SHOWING_N_OF_FOUND_SOUNDS_FOR_QUERY:
            "Showing **{n}/{found}** sounds for query **{query}**.",
        VOICE_TIME_DESCRIPTION: "Show voice channel time leaderboard.",
        VOICE_TIME_PERIOD_DESCRIPTION: "Time period to show (default: 7 days).",
        VOICE_TIME_TITLE: "Voice time — last {days} days",
        VOICE_TIME_TITLE_TODAY: "Voice time — today (since 4 AM)",
        VOICE_TIME_NO_DATA: "No voice time data for this period.",
        DAYS_PRESENT_DESCRIPTION:
            "Show how many days users were present in voice channels.",
        DAYS_PRESENT_PERIOD_DESCRIPTION:
            "Number of days to check, 1-366 (default: 28).",
        DAYS_PRESENT_TITLE: "Days present — last {days} days",
        DAYS_PRESENT_NO_DATA: "No voice presence data for this period.",
        DAYS_PRESENT_INVALID_RANGE:
            "Period must be between {min} and {max} days.",
        DAYS_PRESENT_LISTING_SKIPPED:
            "Day listing unavailable due to the message length limit.",
        DAY_NAMES: [
            "Sunday",
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday",
            "Saturday",
        ],
        DAY_SHORT: ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"],
        MONTH: [
            "January",
            "February",
            "March",
            "April",
            "May",
            "June",
            "July",
            "August",
            "September",
            "October",
            "November",
            "December",
        ],
        MONTH_IN_DATE: [
            "January",
            "February",
            "March",
            "April",
            "May",
            "June",
            "July",
            "August",
            "September",
            "October",
            "November",
            "December",
        ],
        ANNIVERSARY_CMD_DESCRIPTION:
            "Manage anniversaries and their notification channel.",
        ANNIVERSARY_ADD_DESCRIPTION: "Add an anniversary.",
        ANNIVERSARY_REMOVE_DESCRIPTION: "Remove an anniversary by description.",
        ANNIVERSARY_LIST_DESCRIPTION: "List all anniversaries.",
        ANNIVERSARY_CHANNEL_DESCRIPTION: "Set the notification channel.",
        ANNIVERSARY_DATE_OPTION: "Event date in YYYY-MM-DD format.",
        ANNIVERSARY_DESCRIPTION_OPTION: "Description of the event.",
        ANNIVERSARY_CHANNEL_OPTION: "Channel for anniversary notifications.",
        ANNIVERSARY_INVALID_DATE: "Invalid date format. Use YYYY-MM-DD.",
        ANNIVERSARY_ADDED: "Anniversary added: {date} — {description}.",
        ANNIVERSARY_ALREADY_EXISTS:
            "Such anniversary (date + description) already exists.",
        ANNIVERSARY_REMOVED: "Removed anniversary: {description}.",
        ANNIVERSARY_NOT_FOUND:
            'No anniversary with description "{description}".',
        ANNIVERSARY_LIST_EMPTY: "No anniversaries saved.",
        ANNIVERSARY_LIST_TITLE: "Anniversaries ({n}):",
        ANNIVERSARY_LIST_CMD_DESCRIPTION:
            "Show anniversaries sorted from the next upcoming one.",
        ANNIVERSARY_CHANNEL_SET:
            "Anniversary notifications will be sent to {channel}.",
        ANNIVERSARY_DAILY_TITLE: "🎉 Anniversaries — {date}",
        ANNIVERSARY_ORDINAL: "{n}. anniversary (since {date})",
        ANNIVERSARY_PLANNED_TODAY: "planned for today",
        ANNIVERSARY_EMOJI_OPTION: "Emoji for this anniversary.",
        ANNIVERSARY_INVALID_EMOJI: "Invalid emoji. Use a single emoji.",
        ANNIVERSARY_TEST_DESCRIPTION: "Preview the daily notification.",
        ANNIVERSARY_TEST_TITLE: "Anniversaries — preview",
        ANNIVERSARY_TEST_EMPTY: "Nothing to show — no anniversaries saved.",
        ANNIVERSARY_WHEN_TODAY: "Today",
        ANNIVERSARY_WHEN_IN_ONE_DAY: "In 1 day",
        ANNIVERSARY_WHEN_IN_DAYS: "In {n} days",
        ANNIVERSARY_YEARS_SHORT: "{n}. anniversary",
        ANNIVERSARY_LIST_MORE: "…and {n} more",
    },
    pl: {
        DISCONNECT_BOT_FROM_THE_VOICE_CHANNEL:
            "Rozłącza bota z kanału głosowego.",
        IM_NOT_CONNECTED_TO_A_VOICE_CHANNEL:
            "Nie jestem połączony z kanałem głosowym.",
        BYE: "Narka!",
        MAKE_BOT_JOIN_TO_THE_VOICE_CHANNEL_YOU_ARE_IN:
            "Zrób, aby bot dołączył do kanału głosowego, w którym jesteś.",
        YOU_NEED_TO_BE_IN_A_VOICE_CHANNEL_TO_USE_THIS_COMMAND:
            "Musisz być w kanale głosowym, aby użyć tej komendy!",
        I_AM_ALREADY_CONNECTED_TO_A_VOICE_CHANNEL:
            "Jestem już połączony z kanałem głosowym!",
        I_AM_ALREADY_CONNECTING_TO_A_VOICE_CHANNEL:
            "Aktualnie łączę się z kanałem głosowym!",
        JOINED_TO_THE_VOICE_CHANNEL_XYZ:
            "Dołączyłem do kanału głosowego: {channel}",
        WE_ARE_SCHEDULED: "Jesteśmy umówieni...",
        PLAY_RANDOM_SOUND: "Odtwórz losowo jeden z dostępnych dźwięków.",
        PLAY_ONE_OF_AVAILABLE_SOUNDS: "Odtwórz jeden z dostępnych dźwięków.",
        IDENTIFIER: "identyfikator",
        IDENTIFIER_DESCRIPTION: "Nazwa identyfikująca dźwięk.",
        REFRESH_SOUND_IDS: "Odśwież identyfikatory dźwięków.",
        SOUND_IDS_REFRESHED_LOADED_N_SOUNDS:
            "Identyfikatory dźwięków odświeżone, załadowano {n} dźwięków.",
        FAILED_TO_REFRESH_SOUND_IDS:
            "Nie udało się odświeżyć identyfikatorów dźwięków.",
        LATEST_SOUNDS: "Najnowsze dźwięki ({n}):",
        GET_SOUNDBOARD_FILTERED_BY_MATCHING_TEXT:
            "Wczytaj soundboard filtrowany według pasującego tekstu.",
        QUERY: "zapytanie",
        QUERY_DESCRIPTION: "Zapytanie wyszukiwania dla soundboardu.",
        NO_SOUNDS_MATCHING_YOUR_QUERY:
            "Nie znaleziono dźwięków pasujących do Twojego zapytania.",
        SHOWING_N_OF_FOUND_SOUNDS_FOR_QUERY:
            "Pokazano **{n}/{found}** dźwięków dla zapytania **{query}**.",
        VOICE_TIME_DESCRIPTION: "Pokaż ranking czasu na kanałach głosowych.",
        VOICE_TIME_PERIOD_DESCRIPTION:
            "Okres czasu do wyświetlenia (domyślnie: 7 dni).",
        VOICE_TIME_TITLE: "Czas na voice — ostatnie {days} dni",
        VOICE_TIME_TITLE_TODAY: "Czas na voice — dzisiaj (od 4 rano)",
        VOICE_TIME_NO_DATA: "Brak danych o czasie na voice w tym okresie.",
        DAYS_PRESENT_DESCRIPTION:
            "Pokaż ile dni użytkownicy byli obecni na kanałach głosowych.",
        DAYS_PRESENT_PERIOD_DESCRIPTION:
            "Liczba dni do sprawdzenia, 1-366 (domyślnie: 28).",
        DAYS_PRESENT_TITLE: "Dni obecności — ostatnie {days} dni",
        DAYS_PRESENT_NO_DATA: "Brak danych o obecności na voice w tym okresie.",
        DAYS_PRESENT_INVALID_RANGE: "Okres musi być między {min} a {max} dni.",
        DAYS_PRESENT_LISTING_SKIPPED:
            "Listowanie dni niedostępne ze względu na limit długości wiadomości.",
        DAY_NAMES: [
            "Niedziela",
            "Poniedziałek",
            "Wtorek",
            "Środa",
            "Czwartek",
            "Piątek",
            "Sobota",
        ],
        DAY_SHORT: ["Nd", "Pn", "Wt", "Śr", "Cz", "Pt", "So"],
        MONTH: [
            "Styczeń",
            "Luty",
            "Marzec",
            "Kwiecień",
            "Maj",
            "Czerwiec",
            "Lipiec",
            "Sierpień",
            "Wrzesień",
            "Październik",
            "Listopad",
            "Grudzień",
        ],
        MONTH_IN_DATE: [
            "stycznia",
            "lutego",
            "marca",
            "kwietnia",
            "maja",
            "czerwca",
            "lipca",
            "sierpnia",
            "września",
            "października",
            "listopada",
            "grudnia",
        ],
        ANNIVERSARY_CMD_DESCRIPTION:
            "Zarządzaj rocznicami i kanałem powiadomień.",
        ANNIVERSARY_ADD_DESCRIPTION: "Dodaj rocznicę.",
        ANNIVERSARY_REMOVE_DESCRIPTION: "Usuń rocznicę po opisie.",
        ANNIVERSARY_LIST_DESCRIPTION: "Wyświetl wszystkie rocznice.",
        ANNIVERSARY_CHANNEL_DESCRIPTION: "Ustaw kanał powiadomień.",
        ANNIVERSARY_DATE_OPTION: "Data wydarzenia w formacie RRRR-MM-DD.",
        ANNIVERSARY_DESCRIPTION_OPTION: "Opis wydarzenia.",
        ANNIVERSARY_CHANNEL_OPTION: "Kanał powiadomień o rocznicach.",
        ANNIVERSARY_INVALID_DATE: "Nieprawidłowy format daty. Użyj RRRR-MM-DD.",
        ANNIVERSARY_ADDED: "Dodano rocznicę: {date} — {description}.",
        ANNIVERSARY_ALREADY_EXISTS: "Taka rocznica (data + opis) już istnieje.",
        ANNIVERSARY_REMOVED: "Usunięto rocznicę: {description}.",
        ANNIVERSARY_NOT_FOUND:
            'Nie znaleziono rocznicy o opisie "{description}".',
        ANNIVERSARY_LIST_EMPTY: "Brak zapisanych rocznic.",
        ANNIVERSARY_LIST_TITLE: "Rocznice ({n}):",
        ANNIVERSARY_LIST_CMD_DESCRIPTION:
            "Pokaż rocznice posortowane od najbliższej.",
        ANNIVERSARY_CHANNEL_SET:
            "Powiadomienia o rocznicach będą wysyłane na {channel}.",
        ANNIVERSARY_DAILY_TITLE: "🎉 Rocznice — {date}",
        ANNIVERSARY_ORDINAL: "{n}. rocznica (od {date})",
        ANNIVERSARY_PLANNED_TODAY: "zaplanowane na dziś",
        ANNIVERSARY_EMOJI_OPTION: "Emoji dla tej rocznicy.",
        ANNIVERSARY_INVALID_EMOJI:
            "Nieprawidłowe emoji. Użyj pojedynczego emoji.",
        ANNIVERSARY_TEST_DESCRIPTION: "Podgląd powiadomienia o rocznicach.",
        ANNIVERSARY_TEST_TITLE: "Rocznice — podgląd",
        ANNIVERSARY_TEST_EMPTY:
            "Nie ma czego pokazać — brak zapisanych rocznic.",
        ANNIVERSARY_WHEN_TODAY: "Dzisiaj",
        ANNIVERSARY_WHEN_IN_ONE_DAY: "Za 1 dzień",
        ANNIVERSARY_WHEN_IN_DAYS: "Za {n} dni",
        ANNIVERSARY_YEARS_SHORT: "{n}. rocznica",
        ANNIVERSARY_LIST_MORE: "…oraz {n} kolejnych",
    },
    interpolate,
};
