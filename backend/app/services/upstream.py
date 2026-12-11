from typing import Any

import httpx

from app.core.errors import UpstreamServiceError


async def get_json(
    client: httpx.AsyncClient,
    service: str,
    url: str,
    params: dict[str, Any] | list[tuple[str, str]],
) -> dict[str, Any]:
    try:
        response = await client.get(url, params=params)
        response.raise_for_status()
        payload = response.json()
    except httpx.TimeoutException as exc:
        raise UpstreamServiceError(service, "le service a dépassé le délai d'attente") from exc
    except httpx.HTTPStatusError as exc:
        raise UpstreamServiceError(
            service,
            f"réponse HTTP {exc.response.status_code}",
        ) from exc
    except httpx.RequestError as exc:
        raise UpstreamServiceError(service, "service momentanément inaccessible") from exc
    except ValueError as exc:
        raise UpstreamServiceError(service, "réponse JSON invalide") from exc

    if not isinstance(payload, dict):
        raise UpstreamServiceError(service, "format de réponse inattendu")
    return payload
