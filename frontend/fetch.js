export async function backendFetch(url, options) {
    try {
        return await fetch(url, options);
    } catch (error) {
        document.querySelector("#showUnkownError").textContent = "Das Backend ist nicht erreichbar.";
        document.getElementById('unkownErrorDialog').showModal();
        return null; // der Aufrufer prüft darauf und bricht ab
    }
}