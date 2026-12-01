package main

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/labstack/echo/v4"
	. "github.com/smartystreets/goconvey/convey"
)

func TestIsEpinioAuthLoginUnavailable(t *testing.T) {
	Convey("isEpinioAuthLoginUnavailable", t, func() {
		So(isEpinioAuthLoginUnavailable(nil), ShouldBeFalse)
		So(isEpinioAuthLoginUnavailable(&epinioLoginStatusError{status: http.StatusUnauthorized}), ShouldBeFalse)
		So(isEpinioAuthLoginUnavailable(&epinioLoginStatusError{status: http.StatusNotFound}), ShouldBeTrue)
		So(isEpinioAuthLoginUnavailable(&epinioLoginStatusError{status: http.StatusMethodNotAllowed}), ShouldBeTrue)
	})
}

func TestForwardEpinioSessionCookie(t *testing.T) {
	Convey("forwardEpinioSessionCookie", t, func() {
		e := echo.New()

		Convey("forwards only EPINIO_SESSION", func() {
			req := httptest.NewRequest(http.MethodGet, "/pp/v1/auth/cookielogin", nil)
			req.AddCookie(&http.Cookie{Name: "console-session", Value: "jetstream"})
			req.AddCookie(&http.Cookie{Name: "CSRF", Value: "jetstream-csrf"})
			req.AddCookie(&http.Cookie{Name: "EPINIO_SESSION", Value: "epinio-jwt"})
			rec := httptest.NewRecorder()
			c := e.NewContext(req, rec)

			out := httptest.NewRequest(http.MethodGet, "https://epinio.example/api/v1/me", nil)
			forwardEpinioSessionCookie(c, out)

			So(len(out.Cookies()), ShouldEqual, 1)
			So(out.Cookies()[0].Name, ShouldEqual, "EPINIO_SESSION")
			So(out.Cookies()[0].Value, ShouldEqual, "epinio-jwt")
		})

		Convey("no-ops when EPINIO_SESSION is absent", func() {
			req := httptest.NewRequest(http.MethodGet, "/pp/v1/auth/cookielogin", nil)
			req.AddCookie(&http.Cookie{Name: "console-session", Value: "jetstream"})
			rec := httptest.NewRecorder()
			c := e.NewContext(req, rec)

			out := httptest.NewRequest(http.MethodGet, "https://epinio.example/api/v1/me", nil)
			forwardEpinioSessionCookie(c, out)

			So(len(out.Cookies()), ShouldEqual, 0)
		})
	})
}
