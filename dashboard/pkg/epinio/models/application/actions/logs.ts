import { openTab } from "../../../utils/dock-state";
import { App } from "../ui-types";
import { t } from "../../../src/i18n";
import { useNotificationsStore } from "../../../store/notifications";

export function showAppLog(app: App) {
    try {
        openTab({
            id:        `epinio-${ app.meta.namespace }/${ app.meta.name }-app-logs`,
            label:     `${ app.meta.name } - App Logs`,
            icon:      'file',
            component: 'ApplicationLogs',
            props:     {
                application: app,
                endpoint:    `/wapi/v1/namespaces/${app.meta.namespace}/applications/${app.meta.name}/logs`
            }
        });
    } catch (e) {
        console.log(e);
        useNotificationsStore().error({
            title:   t('epinio.growl.application.appLogs.error.title'),
            message: t('epinio.growl.application.appLogs.error.message'),
        });
    }
}

export function showStagingLog(app: App) {
    const stageId = app.stageId;

    if (!stageId) {
        useNotificationsStore().error({
            title:   t('epinio.growl.application.buildLogs.noInfo.title'),
            message: t('epinio.growl.application.buildLogs.noInfo.message', { name: app.meta.name }),
        });

        return;
    }

    try {
        openTab({
        id:        `epinio-${ app.meta.namespace }/${ app.meta.name }-logs-${ stageId }`,
        label:     `${ app.meta.name } - Build - ${ stageId }`,
        icon:      'file',
        component: 'ApplicationLogs',
        props:     {
            application: app,
            endpoint:    `/wapi/v1/namespaces/${app.meta.namespace}/staging/${stageId}/logs`,
            ansiToHtml:  true
        }
        });
    } catch (e) {
        console.log(e);
        useNotificationsStore().error({
            title:   t('epinio.growl.application.buildLogs.error.title'),
            message: t('epinio.growl.application.buildLogs.error.message'),
        });
    }
}