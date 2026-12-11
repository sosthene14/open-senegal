import unittest

import httpx

from app.core.errors import UpstreamServiceError
from app.services.open_meteo import FORECAST_URL, get_conditions, search_locations
from app.services.soilgrids import SOILGRIDS_URL, get_soil_properties


class UpstreamServiceTests(unittest.IsolatedAsyncioTestCase):
    async def test_conditions_requests_seven_past_days_and_configured_forecast(self) -> None:
        requests: list[httpx.Request] = []

        def handler(request: httpx.Request) -> httpx.Response:
            requests.append(request)
            return httpx.Response(200, json={"hourly": {}, "daily": {}})

        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            result = await get_conditions(client, 14.7, -17.4, 3)

        self.assertIn("hourly", result)
        self.assertEqual(str(requests[0].url), f"{FORECAST_URL}?{requests[0].url.query.decode()}")
        self.assertEqual(requests[0].url.params["past_days"], "7")
        self.assertEqual(requests[0].url.params["forecast_days"], "3")
        self.assertIn("soil_moisture_0_to_1cm", requests[0].url.params["hourly"])
        self.assertIn("et0_fao_evapotranspiration", requests[0].url.params["daily"])

    async def test_geocoding_uses_french_and_limits_results(self) -> None:
        requests: list[httpx.Request] = []

        def handler(request: httpx.Request) -> httpx.Response:
            requests.append(request)
            return httpx.Response(200, json={"results": []})

        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            await search_locations(client, "Dakar", 5)

        self.assertEqual(requests[0].url.params["language"], "fr")
        self.assertEqual(requests[0].url.params["count"], "5")

    async def test_soilgrids_requests_expected_properties(self) -> None:
        requests: list[httpx.Request] = []

        def handler(request: httpx.Request) -> httpx.Response:
            requests.append(request)
            return httpx.Response(200, json={"properties": {}})

        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            await get_soil_properties(client, 14.7, -17.4)

        self.assertTrue(str(requests[0].url).startswith(SOILGRIDS_URL))
        query = requests[0].url.params
        self.assertEqual(query.get_list("property"), ["clay", "sand", "phh2o", "soc"])
        self.assertEqual(query.get_list("depth"), ["0-5cm", "5-15cm", "15-30cm", "30-60cm"])

    async def test_upstream_http_errors_are_reported(self) -> None:
        def handler(_request: httpx.Request) -> httpx.Response:
            return httpx.Response(503)

        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            with self.assertRaises(UpstreamServiceError):
                await search_locations(client, "Dakar", 5)
